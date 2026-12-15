"""Veu dels assistents d'estudi: torna l'MP3 d'un tros de resposta (només administradors)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ..deps import admin_user, container

router = APIRouter(prefix="/speech", tags=["speech"], dependencies=[Depends(admin_user)])


class SpeakIn(BaseModel):
    text: str = Field(max_length=2000)


@router.post("")
def speak(body: SpeakIn, c: Container = Depends(container)):
    audio = c.speech.read(body.text)
    headers = {"Cache-Control": "private, max-age=3600"}
    return Response(audio, media_type="audio/mpeg", headers=headers)
