"""Lectura en veu alta de les respostes dels assistents d'estudi (veu catalana central)."""

from __future__ import annotations

from ..domain.errors import InvalidInput
from ..domain.ports import Speaker

MAX_CHARS = 1500  # un tros de resposta: el frontend en demana diversos seguits


class SpeechService:
    def __init__(self, speaker: Speaker):
        self._speaker = speaker

    def read(self, text: str) -> bytes:
        text = " ".join(text.split())
        if not text:
            raise InvalidInput("No hi ha res per llegir")
        if len(text) > MAX_CHARS:
            raise InvalidInput(f"El tros no pot passar dels {MAX_CHARS} caràcters")
        return self._speaker.synthesize(text)
