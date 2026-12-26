"""API del tutor d'AWS (només administradors, com la resta de la secció)."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ....domain.identity import User
from .. import shapes
from ..deps import admin_user, container
from ..streaming import stream_answer

router = APIRouter(prefix="/aws", tags=["aws"], dependencies=[Depends(admin_user)])


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=12000)


class AskIn(BaseModel):
    service: str = Field(default="", max_length=100)
    concept: str = Field(default="", max_length=8000)
    level: str = Field(default="", max_length=20)
    question: str = Field(default="", max_length=6000)
    history: list[Turn] = Field(default_factory=list, max_length=40)


class ExplainIn(BaseModel):
    topic: str = Field(max_length=240)  # també «Document: …»
    level: str = Field(max_length=20)


class QuizIn(ExplainIn):
    count: int = 5


@router.post("/explain")
def explain(body: ExplainIn, c: Container = Depends(container)):
    return {"answer": c.tutor.explain(body.topic, body.level)}


@router.post("/quiz")
def quiz(body: QuizIn, c: Container = Depends(container)):
    cards = c.tutor.quiz(body.topic, body.level, body.count)
    return {"cards": [{"question": q, "answer": a} for q, a in cards]}


@router.post("/tutor")
def ask(body: AskIn, c: Container = Depends(container)):
    history = [(t.role, t.text) for t in body.history]
    return {"answer": c.tutor.ask(body.service, body.concept, body.question, history, body.level)}


@router.post("/tutor/stream")
def ask_stream(body: AskIn, c: Container = Depends(container)):
    history = [(t.role, t.text) for t in body.history]
    return stream_answer(
        c.tutor.ask_stream(body.service, body.concept, body.question, history, body.level)
    )


@router.get("/tutor/stream", status_code=204)
def warm(c: Container = Depends(container)):
    c.tutor.warm()


class NeedIn(BaseModel):
    name: str = Field(max_length=200)


@router.get("/needs")
def custom_needs(c: Container = Depends(container)):
    return [shapes.custom_need(n) for n in c.aws_notes.needs()]


@router.post("/needs", status_code=201)
def create_need(body: NeedIn, c: Container = Depends(container)):
    return shapes.custom_need(c.aws_notes.create_need(body.name))


@router.delete("/needs/{need_id}", status_code=204)
def delete_need(need_id: int, c: Container = Depends(container)):
    c.aws_notes.delete_need(need_id)


class MarkIn(BaseModel):
    key: str = Field(max_length=80)
    level: int


@router.get("/marks")
def marks(user: User = Depends(admin_user), c: Container = Depends(container)):
    return c.aws_notes.marks(user.id)


@router.put("/marks")
def set_mark(body: MarkIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    c.aws_notes.set_mark(user.id, body.key, body.level)
    return c.aws_notes.marks(user.id)


class SavedIn(BaseModel):
    question: str = Field(max_length=2000)
    answer: str = Field(max_length=20000)


@router.get("/saved")
def saved(user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.saved_answer(a) for a in c.aws_notes.saved(user.id)]


@router.post("/saved", status_code=201)
def save_answer(body: SavedIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return shapes.saved_answer(c.aws_notes.save_answer(user.id, body.question, body.answer))


@router.delete("/saved/{saved_id}", status_code=204)
def delete_saved(
    saved_id: int, user: User = Depends(admin_user), c: Container = Depends(container)
):
    c.aws_notes.delete_saved(user.id, saved_id)


class TestIn(BaseModel):
    material: str = Field(max_length=20000)
    count: int = 5
    avoid: list[str] = Field(default_factory=list, max_length=200)


@router.post("/test")
def make_test(body: TestIn, c: Container = Depends(container)):
    return {"questions": c.tutor.test(body.material, body.count, body.avoid)}


class ExamIn(BaseModel):
    domain: str = Field(max_length=20)
    count: int = 1
    seed: int = 0
    avoid: list[str] = Field(default_factory=list, max_length=200)


@router.post("/exam")
def make_exam_questions(body: ExamIn, c: Container = Depends(container)):
    """Simulacre Professional (SAP-C02): preguntes noves d'un domini de l'examen."""
    return {"questions": c.tutor.exam(body.domain, body.count, body.avoid, body.seed)}


class ExamQuestionIn(BaseModel):
    question: str = Field(max_length=4000)
    options: list[str] = Field(min_length=4, max_length=4)
    correct: int
    explanations: list[str] = Field(default_factory=list, max_length=4)
    topic: str = Field(default="", max_length=200)


class ExamMissIn(BaseModel):
    domain: str = Field(max_length=20)
    question: ExamQuestionIn


@router.get("/exam/misses")
def exam_misses(user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.exam_miss(x) for x in c.aws_notes.exam_misses(user.id)]


@router.post("/exam/misses", status_code=201)
def add_exam_miss(
    body: ExamMissIn, user: User = Depends(admin_user), c: Container = Depends(container)
):
    miss = c.aws_notes.add_exam_miss(user.id, body.domain, body.question.model_dump())
    return shapes.exam_miss(miss)


@router.delete("/exam/misses/{miss_id}", status_code=204)
def delete_exam_miss(
    miss_id: int, user: User = Depends(admin_user), c: Container = Depends(container)
):
    c.aws_notes.delete_exam_miss(user.id, miss_id)


class HighlightIn(BaseModel):
    topic: str = Field(max_length=120)
    part: int
    text: str = Field(max_length=2000)


@router.get("/highlights")
def highlights(user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.highlight(item) for item in c.aws_notes.highlights(user.id)]


@router.post("/highlights", status_code=201)
def add_highlight(
    body: HighlightIn, user: User = Depends(admin_user), c: Container = Depends(container)
):
    return shapes.highlight(c.aws_notes.add_highlight(user.id, body.topic, body.part, body.text))


@router.delete("/highlights/{highlight_id}", status_code=204)
def delete_highlight(
    highlight_id: int,
    user: User = Depends(admin_user),
    c: Container = Depends(container),
):
    c.aws_notes.delete_highlight(user.id, highlight_id)
