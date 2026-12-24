"""Versions de la memòria del TFM que l'usuari puja des de la web."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime


@dataclass(frozen=True)
class MemoryVersion:
    """Una memòria pujada. `data` té la mateixa forma que knowledge.json (apartats i figures)."""

    id: int | None
    filename: str
    saved_at: datetime | None  # quan es va desar el document
    created_at: datetime | None = None
    activated_at: datetime | None = None  # la que val és la que s'ha activat l'última
    data: dict = field(default_factory=dict)


@dataclass(frozen=True)
class DerivedPart:
    """Contingut d'estudi fet a partir de la memòria (un grup de «Decisions», el glossari…).

    `reviewed` és fals mentre és el de la versió anterior i encara no s'ha repassat amb la nova."""

    part: str
    items: list[dict]
    reviewed: bool = False
    changes: dict = field(default_factory=dict)  # què ha canviat: {"changed", "added", "removed"}
