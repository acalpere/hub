"""Lectura en veu alta de les respostes dels assistents d'estudi (veu catalana central)."""

from __future__ import annotations

from ..domain.errors import InvalidInput, Unavailable
from ..domain.ports import Speaker, Transcriber

MAX_CHARS = 1500  # un tros de resposta: el frontend en demana diversos seguits
DICTATION_LANGUAGE = "ca-ES"
READING_LANGUAGES = (DICTATION_LANGUAGE, "en-GB", "en-US")
SAMPLE_RATES = (8000, 16000)  # PCM que accepta Transcribe en directe


class SpeechService:
    def __init__(self, speaker: Speaker, transcriber: Transcriber | None = None):
        self._speaker = speaker
        self._transcriber = transcriber

    def read(self, text: str, language: str = DICTATION_LANGUAGE) -> bytes:
        text = " ".join(text.split())
        if not text:
            raise InvalidInput("No hi ha res per llegir")
        if len(text) > MAX_CHARS:
            raise InvalidInput(f"El tros no pot passar dels {MAX_CHARS} caràcters")
        if language not in READING_LANGUAGES:
            raise InvalidInput("No hi ha veu en aquesta llengua")
        return self._speaker.synthesize(text, language)

    def dictation(self, sample_rate: int) -> dict:
        """Enllaç per dictar en català amb Amazon Transcribe (el navegador hi parla directament)."""
        if sample_rate not in SAMPLE_RATES:
            raise InvalidInput("Freqüència de mostreig no admesa")
        if self._transcriber is None:
            raise Unavailable("El dictat de qualitat no està configurat aquí.")
        url = self._transcriber.stream_url(DICTATION_LANGUAGE, sample_rate)
        return {"url": url, "language": DICTATION_LANGUAGE, "sample_rate": sample_rate}
