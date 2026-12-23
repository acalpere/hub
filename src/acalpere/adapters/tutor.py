"""Tutor d'AWS: Bedrock (API Converse, amb el rol de la Lambda) o l'API d'Anthropic (en local)."""

from __future__ import annotations

import base64
import json
import logging
import urllib.error
import urllib.request
from collections.abc import Iterator

from ..domain.errors import Unavailable

log = logging.getLogger(__name__)

SYSTEM = (
    "Ets un tutor tècnic d'Amazon Web Services, ciència de dades i enginyeria de dades que ajuda "
    "una persona a estudiar i defensar decisions. Respon sempre en català central estàndard "
    "(el de Barcelona), mai en valencià ni amb formes valencianes («aquest», «aquell», "
    "«serveix», «veure», «sortir», «cinquè», i no «este», «eixe», «servix», «vore», "
    "«eixir», «quint»), amb un to clar i proper, de manera rigorosa i concreta (noms reals "
    "de funcions, límits i preus aproximats quan convingui, i diu-ho si no n'estàs segur). "
    "Escriu text pla, sense Markdown ni llistes amb símbols: paràgrafs curts separats per una "
    "línia en blanc, perquè es llegeixin bé al mòbil. Màxim unes 250 paraules, tret que et "
    "demanin més. Sovint la pregunta arriba dictada per veu i pot tenir paraules mal "
    "transcrites (termes tècnics, sigles o noms en anglès escrits com sonen: «be em "
    "vint-i-cinc» per BM25, «efa u» per F1, «mac nemar» per McNemar, «but strap» per "
    "bootstrap). Interpreta-la pel context i, si l'has hagut de reinterpretar, comença dient "
    "en una frase com l'has entesa."
)


def build_messages(
    service: str, concept: str, question: str, history: list[tuple[str, str]]
) -> list[tuple[str, str]]:
    """Missatges (rol, text) que comencen per «user» i alternen rols, com exigeixen les APIs."""
    if concept:
        context = f"Estic estudiant el servei «{service}». Concepte dels meus apunts: «{concept}»."
    else:
        context = f"Estic estudiant {service}. Et faré preguntes lliures."
    turns = [
        ("user", context),
        *history,
        ("user", question),
    ]
    merged: list[tuple[str, str]] = []
    for role, text in turns:
        if merged and merged[-1][0] == role:  # dos seguits del mateix rol: es ajunten
            merged[-1] = (role, f"{merged[-1][1]}\n\n{text}")
        else:
            merged.append((role, text))
    return merged


class AnthropicTutor:
    """Per a local: sense AWS, amb una clau de l'API d'Anthropic (ACALPERE_ANTHROPIC_API_KEY)."""

    URL = "https://api.anthropic.com/v1/messages"

    def __init__(self, api_key: str, model: str):
        self._key = api_key
        self._model = model

    def warm(self) -> None:
        return None

    def _request(
        self,
        service: str,
        concept: str,
        question: str,
        history: list[tuple[str, str]],
        max_tokens: int,
        images: list[bytes] | None,
        stream: bool = False,
    ) -> urllib.request.Request:
        messages: list[dict] = [
            {"role": r, "content": t}
            for r, t in build_messages(service, concept, question, history)
        ]
        if images:  # les figures van amb l'última pregunta, abans del text
            pictures = [
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": "image/png",
                        "data": base64.b64encode(image).decode(),
                    },
                }
                for image in images
            ]
            last = messages[-1]
            last["content"] = [*pictures, {"type": "text", "text": last["content"]}]
        body = {
            "model": self._model,
            "max_tokens": max_tokens,
            "temperature": 0.3,
            "system": SYSTEM,
            "messages": messages,
            **({"stream": True} if stream else {}),
        }
        return urllib.request.Request(
            self.URL,
            data=json.dumps(body).encode(),
            headers={
                "x-api-key": self._key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
        )

    def answer(
        self,
        service: str,
        concept: str,
        question: str,
        history: list[tuple[str, str]],
        max_tokens: int = 900,
        images: list[bytes] | None = None,
    ) -> str:
        req = self._request(service, concept, question, history, max_tokens, images)
        try:
            with urllib.request.urlopen(req, timeout=60) as res:  # noqa: S310 (URL fixa, https)
                parts = json.load(res)["content"]
        except (urllib.error.URLError, OSError, ValueError, KeyError):
            log.exception("El tutor no ha pogut respondre")
            raise Unavailable("El tutor no està disponible ara mateix.") from None
        return "".join(p.get("text", "") for p in parts if p.get("type") == "text").strip()

    def stream(
        self,
        service: str,
        concept: str,
        question: str,
        history: list[tuple[str, str]],
        max_tokens: int = 900,
        images: list[bytes] | None = None,
    ) -> Iterator[str]:
        req = self._request(service, concept, question, history, max_tokens, images, stream=True)
        try:
            with urllib.request.urlopen(req, timeout=60) as res:  # noqa: S310 (URL fixa, https)
                for line in res:  # esdeveniments SSE: només interessen les línies «data:»
                    if not line.startswith(b"data:"):
                        continue
                    event = json.loads(line[5:])
                    if event.get("type") == "error":
                        raise ValueError(event.get("error"))
                    text = event.get("delta", {}).get("text")
                    if text:
                        yield text
        except (urllib.error.URLError, OSError, ValueError):
            log.exception("El tutor no ha pogut respondre")
            raise Unavailable("El tutor no està disponible ara mateix.") from None


class BedrockTutor:
    def __init__(self, model_id: str, region: str, client=None):
        self._model = model_id
        self._region = region
        self._client = client

    def _bedrock(self):
        if self._client is None:
            import boto3

            self._client = boto3.client("bedrock-runtime", region_name=self._region)
        return self._client

    def warm(self) -> None:
        self._bedrock()

    def _request(
        self,
        service: str,
        concept: str,
        question: str,
        history: list[tuple[str, str]],
        max_tokens: int,
        images: list[bytes] | None,
    ) -> dict:
        messages = [
            {"role": r, "content": [{"text": t}]}
            for r, t in build_messages(service, concept, question, history)
        ]
        if images:  # les figures van amb l'última pregunta, abans del text
            pictures = [{"image": {"format": "png", "source": {"bytes": i}}} for i in images]
            messages[-1]["content"] = [*pictures, *messages[-1]["content"]]
        return {
            "modelId": self._model,
            "system": [{"text": SYSTEM}],
            "messages": messages,
            "inferenceConfig": {"maxTokens": max_tokens, "temperature": 0.3},
        }

    def answer(
        self,
        service: str,
        concept: str,
        question: str,
        history: list[tuple[str, str]],
        max_tokens: int = 900,
        images: list[bytes] | None = None,
    ) -> str:
        request = self._request(service, concept, question, history, max_tokens, images)
        try:
            parts = self._bedrock().converse(**request)["output"]["message"]["content"]
        except Exception:  # sense credencials, model no habilitat, límit…
            log.exception("El tutor no ha pogut respondre")
            raise Unavailable("El tutor no està disponible ara mateix.") from None
        return "".join(p.get("text", "") for p in parts).strip()

    def stream(
        self,
        service: str,
        concept: str,
        question: str,
        history: list[tuple[str, str]],
        max_tokens: int = 900,
        images: list[bytes] | None = None,
    ) -> Iterator[str]:
        request = self._request(service, concept, question, history, max_tokens, images)
        try:
            for event in self._bedrock().converse_stream(**request)["stream"]:
                text = event.get("contentBlockDelta", {}).get("delta", {}).get("text")
                if text:
                    yield text
        except Exception:  # sense credencials, model no habilitat, límit, tall a mitja resposta…
            log.exception("El tutor no ha pogut respondre")
            raise Unavailable("El tutor no està disponible ara mateix.") from None
