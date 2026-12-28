"""API d'estudi de les preposicions angleses (només administradors)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ....application.prepositions import guide
from ....bootstrap import Container
from ....domain.identity import User
from .. import shapes
from ..deps import admin_user, container
from ..streaming import stream_answer
from .phrasal import AskIn, SavedIn

router = APIRouter(
    prefix="/prepositions", tags=["prepositions"], dependencies=[Depends(admin_user)]
)


@router.get("/guide")
def read_guide():
    return shapes.prepositions(guide())


@router.post("/tutor")
def ask(body: AskIn, c: Container = Depends(container)):
    return {"answer": c.prepositions.ask(*body.args())}


@router.post("/tutor/stream")
def ask_stream(body: AskIn, c: Container = Depends(container)):
    return stream_answer(c.prepositions.ask_stream(*body.args()))


@router.get("/tutor/stream", status_code=204)
def warm(c: Container = Depends(container)):
    c.prepositions.warm()


@router.get("/saved")
def saved(user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.saved_answer(answer) for answer in c.prepositions.saved(user.id)]


@router.post("/saved", status_code=201)
def save_answer(body: SavedIn, user: User = Depends(admin_user), c: Container = Depends(container)):
    return shapes.saved_answer(c.prepositions.save_answer(user.id, body.question, body.answer))


@router.delete("/saved/{saved_id}", status_code=204)
def delete_saved(
    saved_id: int, user: User = Depends(admin_user), c: Container = Depends(container)
):
    c.prepositions.delete_saved(user.id, saved_id)
