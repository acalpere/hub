"""API d'estudi de l'anglès: phrasal verbs i preposicions (només administradors)."""

from __future__ import annotations

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ....application.prepositions import guide
from ....bootstrap import Container
from ....domain.identity import User
from .. import shapes
from ..deps import admin_user, container
from ..streaming import stream_answer

router = APIRouter(prefix="/phrasal", tags=["phrasal"], dependencies=[Depends(admin_user)])

Key = Annotated[str, Field(max_length=60)]


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=12000)


class AskIn(BaseModel):
    topic: str = Field(default="", max_length=160)
    concept: str = Field(default="", max_length=8000)
    level: str = Field(default="", max_length=20)
    question: str = Field(default="", max_length=6000)
    history: list[Turn] = Field(default_factory=list, max_length=40)

    def args(self) -> tuple:
        history = [(turn.role, turn.text) for turn in self.history]
        return self.topic, self.concept, self.question, history, self.level


@router.post("/tutor")
def ask(body: AskIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return {"answer": c.phrasal.ask(user.id, *body.args())}


@router.post("/tutor/stream")
def ask_stream(body: AskIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return stream_answer(c.phrasal.ask_stream(user.id, *body.args()))


@router.get("/tutor/stream", status_code=204)
def warm(c: Container = Depends(container)):
    c.phrasal.warm()


@router.get("/prepositions")
def prepositions():
    return shapes.prepositions(guide())


@router.get("/verbs")
def verbs(user: User = Depends(admin_user), c: Container = Depends(container)):
    found = c.phrasal.list(user.id)
    return [shapes.phrasal_verb(v, found.cards.get(v.key)) for v in found.verbs]


class VerbIn(BaseModel):
    verb: str = Field(max_length=60)


@router.post("/verbs", status_code=201)
def add_verb(body: VerbIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return shapes.phrasal_verb(c.phrasal.add(user.id, body.verb), None)


@router.delete("/verbs/{key}", status_code=204)
def remove_verb(key: str, user: User = Depends(admin_user), c: Container = Depends(container)):
    c.phrasal.remove(user.id, key)


class PlaceIn(BaseModel):
    key: Key
    answer: Literal["no", "sona", "si"]
    today: date


@router.put("/cards")
def place(body: PlaceIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return shapes.phrasal_card(c.phrasal.place(user.id, body.key, body.answer, body.today))


class ReviewIn(BaseModel):
    key: Key
    right: bool
    today: date


@router.post("/reviews")
def review(body: ReviewIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return shapes.phrasal_card(c.phrasal.review(user.id, body.key, body.right, body.today))


class FreshIn(BaseModel):
    keys: list[Key] = Field(min_length=1, max_length=12)


@router.post("/quiz")
def fresh(body: FreshIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    """Frases noves per a la sessió (es diu «quiz» perquè va pel camí de les crides llargues)."""
    return {"examples": c.phrasal.fresh_examples(user.id, body.keys)}


class SavedIn(BaseModel):
    question: str = Field(max_length=2000)
    answer: str = Field(max_length=20000)


@router.get("/saved")
def saved(user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.saved_answer(answer) for answer in c.phrasal.saved(user.id)]


@router.post("/saved", status_code=201)
def save_answer(body: SavedIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return shapes.saved_answer(c.phrasal.save_answer(user.id, body.question, body.answer))


@router.delete("/saved/{saved_id}", status_code=204)
def delete_saved(
    saved_id: int, user: User = Depends(admin_user), c: Container = Depends(container)
):
    c.phrasal.delete_saved(user.id, saved_id)
