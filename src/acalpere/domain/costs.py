"""El que cobra AWS, separat per projecte. Un sol compte d'AWS els porta tots."""

from __future__ import annotations

import re
from collections import defaultdict
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date, datetime

# Valor de l'etiqueta «Project» que posa el Terraform de cada projecte, i el nom que es veu.
PROJECTS = {
    "acalpere": "Acalpere",
    "lafidelfil": "La Fidel Fil",
    "arseligendi": "TFM (Arseligendi)",
}
CENT_FRACTION = 0.00005  # per sota d'això són restes de sumar decimals

Key = tuple[date, str, str]  # mes, servei i tipus d'ús, tal com els anomena AWS

# Consum sense etiqueta que, avui, només pot ser d'un projecte (servei i tipus d'ús, com els anomena
# AWS). Guanya la primera regla que encaixa, i a la pantalla surt marcat com a deduït.
ONLY_FROM = (
    (r"gemma|ministral|nova|qwen|sagemaker", "arseligendi"),  # experiments del TFM
    (r"registrar", "arseligendi"),  # l'únic domini registrat a AWS és arseligendi.com
    (r"polly", "acalpere"),  # la veu dels assistents d'estudi
    (r"sonnet.* eu-mp:", "acalpere"),  # Sonnet des d'Irlanda: els assistents d'estudi
    (r" euc1-", "lafidelfil"),  # l'únic projecte que viu a Frankfurt
)


@dataclass(frozen=True)
class CostLine:
    month: date
    project: str  # clau de PROJECTS, o "" si no se sap de qui és
    service: str
    usage: str
    dollars: float
    deduced: bool = False


@dataclass(frozen=True)
class Charge:
    """Import d'un mes per tipus de càrrec: consum, crèdits, descomptes, impostos…"""

    month: date
    kind: str
    dollars: float


@dataclass(frozen=True)
class AccountCosts:
    lines: tuple[CostLine, ...]
    charges: tuple[Charge, ...]
    fetched_at: datetime


def deduce(service: str, usage: str) -> str:
    text = f"{service} {usage}".lower()
    return next((project for rule, project in ONLY_FROM if re.search(rule, text)), "")


def split(everything: Mapping[Key, float], tagged: Mapping[str, Mapping[Key, float]]):
    """Reparteix el total del compte: el que porta etiqueta, el deduït i la resta sense projecte.

    La resta surt de restar, i així la suma dels projectes sempre és el que diu AWS.
    """
    left = defaultdict(float, everything)
    lines = []
    for project, costs in tagged.items():
        for key, dollars in costs.items():
            left[key] -= dollars
            lines.append(CostLine(*_place(key, project), dollars))
    for key, dollars in left.items():
        project = deduce(key[1], key[2])
        lines.append(CostLine(*_place(key, project), dollars, deduced=bool(project)))
    return tuple(x for x in lines if abs(x.dollars) >= CENT_FRACTION)


def _place(key: Key, project: str) -> tuple[date, str, str, str]:
    month, service, usage = key
    return month, project, service, usage


def months_back(day: date, count: int) -> date:
    """Primer dia del mes, comptant `count` mesos amb l'actual."""
    index = day.year * 12 + day.month - count
    return date(index // 12, index % 12 + 1, 1)
