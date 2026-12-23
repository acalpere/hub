"""Glossari de les apps d'estudi (només administradors, com les apps)."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ....domain.identity import User
from .. import shapes
from ..deps import admin_user, container

router = APIRouter(prefix="/glossary", tags=["glossary"], dependencies=[Depends(admin_user)])


class TermIn(BaseModel):
    term: str = Field(max_length=300)
    meaning: str = Field(default="", max_length=2000)


class NewTermIn(TermIn):
    context: str = Field(default="", max_length=2000)  # la frase on surt, per entendre'l bé


@router.get("/{section}")
def glossary(section: str, user: User = Depends(admin_user), c: Container = Depends(container)):
    return [shapes.glossary_term(t) for t in c.glossary.list(user.id, section)]


@router.post("/{section}", status_code=201)
def add_term(
    section: str,
    body: NewTermIn,
    user: User = Depends(admin_user),
    c: Container = Depends(container),
):
    added = c.glossary.add(user.id, section, body.term, body.meaning, body.context)
    return shapes.glossary_term(added)


@router.put("/{section}")
def update_term(
    section: str,
    body: TermIn,
    user: User = Depends(admin_user),
    c: Container = Depends(container),
):
    return shapes.glossary_term(c.glossary.update(user.id, section, body.term, body.meaning))


@router.delete("/{section}", status_code=204)
def remove_term(
    section: str,
    term: str,
    user: User = Depends(admin_user),
    c: Container = Depends(container),
):
    c.glossary.remove(user.id, section, term)
