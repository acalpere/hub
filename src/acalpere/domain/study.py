"""Documentació de cada aprenentatge: el que l'usuari hi afegeix i les fonts que ja portava."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime


@dataclass(frozen=True)
class StudyDocument:
    """Un document afegit a una app d'estudi, tallat en apartats ({"title", "text"})."""

    id: int | None
    area: str
    filename: str
    enabled: bool = True
    chars: int = 0
    created_at: datetime | None = None
    sections: list[dict] = field(default_factory=list)


@dataclass(frozen=True)
class StudySource:
    """Una font que l'app ja porta. Les `fixed` no es poden apagar: tota l'app en surt."""

    key: str
    title: str
    detail: str
    enabled: bool = True
    fixed: bool = False
    url: str = ""
