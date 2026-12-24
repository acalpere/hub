"""API per pujar una memòria nova del TFM i adaptar-hi el contingut (només administradors)."""

from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field

from ....bootstrap import Container
from ..deps import admin_user, container
from .tfm import decode_png

router = APIRouter(prefix="/tfm/memory", tags=["tfm"], dependencies=[Depends(admin_user)])


class SectionIn(BaseModel):
    slug: str = Field(max_length=100, pattern=r"^[a-z0-9-]+$")
    title: str = Field(max_length=400)
    level: int = Field(ge=1, le=4)
    parent: str | None = Field(default=None, max_length=100)
    text: str = Field(max_length=200_000)


class FigureIn(BaseModel):
    id: str = Field(max_length=20)
    caption: str = Field(max_length=2000)
    section: str = Field(max_length=100)
    file: str = Field(max_length=60)


class MemoryIn(BaseModel):
    filename: str = Field(min_length=1, max_length=200)
    saved_at: datetime | None = None
    sections: list[SectionIn]
    figures: list[FigureIn] = Field(default_factory=list)


class PngIn(BaseModel):
    png: str = Field(max_length=4_200_000)  # base64


class ReviewIn(BaseModel):
    part: str = Field(max_length=120)
    items: list[dict] = Field(max_length=20)
    known: list[str] = Field(default_factory=list, max_length=400)
    changed: list[str] = Field(default_factory=list, max_length=400)
    extend: bool = False


class PartIn(BaseModel):
    part: str = Field(max_length=120)
    items: list[dict] = Field(max_length=400)
    changes: dict[str, list[str]] = Field(default_factory=dict)


@router.get("")
def current(c: Container = Depends(container)):
    """La memòria pujada que val ara; `null` si val la que porta l'aplicació."""
    return c.tfm_memory.current()


@router.get("/versions")
def versions(c: Container = Depends(container)):
    active = c.tfm_memory.current_id()
    return [
        {
            "id": v.id,
            "filename": v.filename,
            "saved_at": v.saved_at,
            "created_at": v.created_at,
            "active": v.id == active,
        }
        for v in c.tfm_memory.versions()
    ]


@router.get("/glossary")
def glossary(c: Container = Depends(container)):
    return c.tfm_memory.glossary_items()


@router.post("", status_code=201)
def upload(body: MemoryIn, c: Container = Depends(container)):
    version = c.tfm_memory.upload(
        body.filename,
        body.saved_at,
        [s.model_dump() for s in body.sections],
        [f.model_dump() for f in body.figures],
    )
    return {"id": version.id}


@router.delete("/active", status_code=204)
def use_original(c: Container = Depends(container)):
    c.tfm_memory.use_original()


@router.put("/{version_id}/figures/{file}", status_code=204)
def put_figure(version_id: int, file: str, body: PngIn, c: Container = Depends(container)):
    c.tfm_memory.put_figure(version_id, file, decode_png(body.png))


@router.get("/{version_id}/figures/{file}")
def figure(version_id: int, file: str, c: Container = Depends(container)):
    png = c.tfm_memory.figure(version_id, file)
    # Una versió no canvia mai: el navegador la pot guardar.
    headers = {"Cache-Control": "private, max-age=31536000, immutable"}
    return Response(png, media_type="image/png", headers=headers)


@router.post("/{version_id}/activate", status_code=204)
def activate(version_id: int, c: Container = Depends(container)):
    c.tfm_memory.activate(version_id)


@router.post("/{version_id}/review")
def review(version_id: int, body: ReviewIn, c: Container = Depends(container)):
    return c.tfm_memory.review(
        version_id, body.part, body.items, body.known, body.changed, body.extend
    )


@router.put("/{version_id}/parts", status_code=204)
def save_part(version_id: int, body: PartIn, c: Container = Depends(container)):
    c.tfm_memory.save_part(version_id, body.part, body.items, body.changes)
