"""Ajustos i documentació de les apps d'estudi (només administradors, com les apps)."""

from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ....domain.study import StudyDocument
from .. import shapes
from ..deps import admin_user, container

router = APIRouter(prefix="/study", tags=["study"], dependencies=[Depends(admin_user)])


class ModelIn(BaseModel):
    model: str = Field(max_length=40)


@router.get("/models")
def models(c: Container = Depends(container)):
    open_now, answering = c.tutor_models.status()
    return {
        "current": c.tutor_models.current().key,
        "answering": answering.key,
        "models": [
            {**shapes.tutor_model(x), "open": x.key in open_now} for x in c.tutor_models.all()
        ],
    }


@router.put("/model")
def choose(body: ModelIn, c: Container = Depends(container)):
    return {"current": c.tutor_models.choose(body.model).key}


@router.get("/spending")
def spending(c: Container = Depends(container)):
    s = c.spending.current(c.tutor_models.current().key)
    return {
        "shown": c.spending.shown(),
        "euros": s.euros,
        "since": s.since,
        "until": s.until,
        "complete": s.complete,
        "questions": s.questions,
        "questions_since": s.questions_since,
        "parts": asdict(s.parts),
        "per_question": s.per_question,
    }


class SectionIn(BaseModel):
    title: str = Field(max_length=400)
    text: str


class DocumentIn(BaseModel):
    filename: str = Field(max_length=300)
    sections: list[SectionIn] = Field(max_length=5000)


class EnabledIn(BaseModel):
    enabled: bool


@router.put("/spending/shown", status_code=204)
def show_spending(body: EnabledIn, c: Container = Depends(container)):
    c.spending.show(body.enabled)


def _document(d: StudyDocument) -> dict:
    return {
        "id": d.id,
        "filename": d.filename,
        "enabled": d.enabled,
        "chars": d.chars,
        "created_at": d.created_at,
    }


@router.get("/documents")
def documents(c: Container = Depends(container)):
    return [
        {**area, "documents": [_document(d) for d in area["documents"]]}
        for area in c.study_library.areas()
    ]


@router.post("/{area}/documents", status_code=201)
def add_document(area: str, body: DocumentIn, c: Container = Depends(container)):
    return _document(
        c.study_library.add(area, body.filename, [s.model_dump() for s in body.sections])
    )


@router.put("/documents/{document_id}", status_code=204)
def set_enabled(document_id: int, body: EnabledIn, c: Container = Depends(container)):
    c.study_library.set_enabled(document_id, body.enabled)


@router.delete("/documents/{document_id}", status_code=204)
def remove_document(document_id: int, c: Container = Depends(container)):
    c.study_library.remove(document_id)


@router.put("/{area}/sources/{key}", status_code=204)
def set_source(area: str, key: str, body: EnabledIn, c: Container = Depends(container)):
    c.study_library.set_source(area, key, body.enabled)
