"""Subratllats de qualsevol pàgina, per a qualsevol usuari amb sessió."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ....domain.identity import User
from .. import shapes
from ..deps import container, current_user

router = APIRouter(prefix="/highlights", tags=["highlights"])


class HighlightIn(BaseModel):
    page: str = Field(max_length=200)
    text: str = Field(max_length=2000)


@router.get("")
def highlights(user: User = Depends(current_user), c: Container = Depends(container)):
    return [shapes.highlight(item) for item in c.highlights.list(user.id)]


@router.post("", status_code=201)
def add_highlight(
    body: HighlightIn, user: User = Depends(current_user), c: Container = Depends(container)
):
    return shapes.highlight(c.highlights.add(user.id, body.page, body.text))


@router.delete("/{highlight_id}", status_code=204)
def delete_highlight(
    highlight_id: int,
    user: User = Depends(current_user),
    c: Container = Depends(container),
):
    c.highlights.delete(user.id, highlight_id)
