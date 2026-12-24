"""Veu dels assistents d'estudi: torna l'MP3 d'un tros de resposta (només administradors)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ..deps import admin_user, container

router = APIRouter(prefix="/speech", tags=["speech"], dependencies=[Depends(admin_user)])


class SpeakIn(BaseModel):
    text: str = Field(max_length=2000)
    language: str = Field(default="ca-ES", max_length=10)


class DictationIn(BaseModel):
    sample_rate: int = 16000


@router.post("/dictat")
def dictation(body: DictationIn, c: Container = Depends(container)):
    """Enllaç signat per dictar amb Amazon Transcribe (Poemes)."""
    return c.speech.dictation(body.sample_rate)


@router.post("")
def speak(body: SpeakIn, c: Container = Depends(container)):
    audio = c.speech.read(body.text, body.language)
    headers = {"Cache-Control": "private, max-age=3600"}
    return Response(audio, media_type="audio/mpeg", headers=headers)
