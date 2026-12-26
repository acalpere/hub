"""API d'estudi de l'oposició GSI A2 (mòdul GCI, només administradors)."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ....domain.identity import User
from .. import shapes
from ..deps import admin_user, container
from ..streaming import stream_answer

router = APIRouter(prefix="/gci", tags=["gci"], dependencies=[Depends(admin_user)])


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=12000)


class AskIn(BaseModel):
    topic: str = Field(default="", max_length=160)
    concept: str = Field(default="", max_length=8000)
    level: str = Field(default="", max_length=20)
    question: str = Field(default="", max_length=6000)
    history: list[Turn] = Field(default_factory=list, max_length=40)


class ExplainIn(BaseModel):
    topic: str = Field(max_length=240)  # també «Document: …»
    level: str = Field(max_length=20)


class QuizIn(ExplainIn):
    count: int = 5


@router.post("/tutor")
def ask(body: AskIn, c: Container = Depends(container)):
    history = [(turn.role, turn.text) for turn in body.history]
    return {
        "answer": c.gci_tutor.ask(
            body.topic, body.concept, body.question, history, body.level
        )
    }


@router.post("/tutor/stream")
def ask_stream(body: AskIn, c: Container = Depends(container)):
    history = [(turn.role, turn.text) for turn in body.history]
    return stream_answer(
        c.gci_tutor.ask_stream(body.topic, body.concept, body.question, history, body.level)
    )


@router.get("/tutor/stream", status_code=204)
def warm(c: Container = Depends(container)):
    c.gci_tutor.warm()


@router.post("/explain")
def explain(body: ExplainIn, c: Container = Depends(container)):
    return {"answer": c.gci_tutor.explain(body.topic, body.level)}


@router.post("/quiz")
def quiz(body: QuizIn, c: Container = Depends(container)):
    cards = c.gci_tutor.quiz(body.topic, body.level, body.count)
    return {"cards": [{"question": question, "answer": answer} for question, answer in cards]}


class TestIn(BaseModel):
    material: str = Field(max_length=20000)
    count: int = 5
    avoid: list[str] = Field(default_factory=list, max_length=200)


@router.post("/test")
def make_test(body: TestIn, c: Container = Depends(container)):
    return {"questions": c.gci_tutor.test(body.material, body.count, body.avoid)}


class MarkIn(BaseModel):
    key: str = Field(max_length=100)
    level: int


@router.get("/marks")
def marks(user: User = Depends(admin_user), c: Container = Depends(container)):
    return c.gci_notes.marks(user.id)


@router.put("/marks")
def set_mark(body: MarkIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    c.gci_notes.set_mark(user.id, body.key, body.level)
    return c.gci_notes.marks(user.id)


class SavedIn(BaseModel):
    question: str = Field(max_length=2000)
    answer: str = Field(max_length=20000)


@router.get("/saved")
def saved(user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.saved_answer(answer) for answer in c.gci_notes.saved(user.id)]


@router.post("/saved", status_code=201)
def save_answer(body: SavedIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return shapes.saved_answer(c.gci_notes.save_answer(user.id, body.question, body.answer))


@router.delete("/saved/{saved_id}", status_code=204)
def delete_saved(
    saved_id: int,
    user: User = Depends(admin_user),
    c: Container = Depends(container),
):
    c.gci_notes.delete_saved(user.id, saved_id)


class HighlightIn(BaseModel):
    topic: str = Field(max_length=20)
    part: int
    text: str = Field(max_length=2000)


@router.get("/highlights")
def highlights(user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.highlight(item) for item in c.gci_notes.highlights(user.id)]


@router.post("/highlights", status_code=201)
def add_highlight(
    body: HighlightIn, user: User = Depends(admin_user), c: Container = Depends(container)
):
    return shapes.highlight(c.gci_notes.add_highlight(user.id, body.topic, body.part, body.text))


@router.delete("/highlights/{highlight_id}", status_code=204)
def delete_highlight(
    highlight_id: int,
    user: User = Depends(admin_user),
    c: Container = Depends(container),
):
    c.gci_notes.delete_highlight(user.id, highlight_id)
