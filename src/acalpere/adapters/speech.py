"""Veu dels assistents: Amazon Polly amb la veu neuronal catalana Arlet (català central).

Els navegadors no sempre tenen una veu catalana (Chrome d'escriptori no en té cap) i llavors
llegien amb una veu castellana. Polly dona la mateixa veu a tots els aparells.
"""

from __future__ import annotations

import logging

from ..domain.errors import Unavailable

log = logging.getLogger(__name__)


class PollySpeaker:
    # Català per a les explicacions; anglès (britànic i americà) per als phrasal verbs.
    VOICES = {"ca-ES": "Arlet", "en-GB": "Amy", "en-US": "Joanna"}

    def __init__(self, region: str, client=None):
        self._region = region
        self._client = client

    def _polly(self):
        if self._client is None:
            import boto3

            self._client = boto3.client("polly", region_name=self._region)
        return self._client

    def synthesize(self, text: str, language: str = "ca-ES") -> bytes:
        try:
            out = self._polly().synthesize_speech(
                Text=text,
                VoiceId=self.VOICES[language],
                LanguageCode=language,
                Engine="neural",
                OutputFormat="mp3",
                SampleRate="24000",
            )
            return out["AudioStream"].read()
        except Exception:  # sense credencials (en local), permisos, límit…
            log.exception("Polly no ha pogut llegir el text")
            raise Unavailable("La veu no està disponible ara mateix.") from None
