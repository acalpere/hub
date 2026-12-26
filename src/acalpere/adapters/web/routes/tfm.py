"""API d'estudi de la memòria del TFM (només administradors)."""

from __future__ import annotations

import base64
import binascii
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ....domain.errors import InvalidInput
from ....domain.identity import User
from .. import shapes
from ..deps import admin_user, container
from ..streaming import stream_answer

router = APIRouter(prefix="/tfm", tags=["tfm"], dependencies=[Depends(admin_user)])


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=12000)


class AskIn(BaseModel):
    topic: str = Field(default="", max_length=160)
    concept: str = Field(default="", max_length=1000)
    level: str = Field(default="", max_length=20)
    question: str = Field(default="", max_length=6000)
    history: list[Turn] = Field(default_factory=list, max_length=40)
    # Retalls de la memòria fets amb el rectangle (PNG en base64), com una captura adjunta.
    images: list[Annotated[str, Field(max_length=3_000_000)]] = Field(
        default_factory=list, max_length=2
    )
    images_again: bool = False  # el retall és d'una pregunta anterior (s'hi torna a enviar)


class ExplainIn(BaseModel):
    topic: str = Field(max_length=240)  # també «Document: …»
    level: str = Field(max_length=20)


class QuizIn(ExplainIn):
    count: int = 5


@router.post("/tutor")
def ask(body: AskIn, c: Container = Depends(container)):
    history = [(turn.role, turn.text) for turn in body.history]
    crops = [decode_png(image) for image in body.images]
    return {
        "answer": c.tfm_tutor.ask(
            body.topic,
            body.concept,
            body.question,
            history,
            body.level,
            crops=crops,
            crops_again=body.images_again,
        )
    }


@router.post("/tutor/stream")
def ask_stream(body: AskIn, c: Container = Depends(container)):
    history = [(turn.role, turn.text) for turn in body.history]
    return stream_answer(
        c.tfm_tutor.ask_stream(
            body.topic,
            body.concept,
            body.question,
            history,
            body.level,
            crops=[decode_png(image) for image in body.images],
            crops_again=body.images_again,
        )
    )


@router.get("/tutor/stream", status_code=204)
def warm(c: Container = Depends(container)):
    c.tfm_tutor.warm()


def decode_png(data: str) -> bytes:
    try:
        raw = base64.b64decode(data, validate=True)
    except (binascii.Error, ValueError):
        raise InvalidInput("Imatge no vàlida") from None
    if not raw.startswith(b"\x89PNG\r\n\x1a\n"):
        raise InvalidInput("El retall ha de ser una imatge PNG")
    return raw


@router.post("/explain")
def explain(body: ExplainIn, c: Container = Depends(container)):
    return {"answer": c.tfm_tutor.explain(body.topic, body.level)}


@router.post("/quiz")
def quiz(body: QuizIn, c: Container = Depends(container)):
    cards = c.tfm_tutor.quiz(body.topic, body.level, body.count)
    return {"cards": [{"question": question, "answer": answer} for question, answer in cards]}


class MarkIn(BaseModel):
    key: str = Field(max_length=100)
    level: int


@router.get("/marks")
def marks(user: User = Depends(admin_user), c: Container = Depends(container)):
    return c.tfm_notes.marks(user.id)


@router.put("/marks")
def set_mark(body: MarkIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    c.tfm_notes.set_mark(user.id, body.key, body.level)
    return c.tfm_notes.marks(user.id)


class SavedIn(BaseModel):
    question: str = Field(max_length=2000)
    answer: str = Field(max_length=20000)


@router.get("/saved")
def saved(user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.saved_answer(answer) for answer in c.tfm_notes.saved(user.id)]


@router.post("/saved", status_code=201)
def save_answer(body: SavedIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return shapes.saved_answer(c.tfm_notes.save_answer(user.id, body.question, body.answer))


@router.delete("/saved/{saved_id}", status_code=204)
def delete_saved(
    saved_id: int, user: User = Depends(admin_user), c: Container = Depends(container)
):
    c.tfm_notes.delete_saved(user.id, saved_id)
