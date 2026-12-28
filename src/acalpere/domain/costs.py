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

# Mesos en què un mateix consum era de dos projectes i cap etiqueta no els separava. La part de
# cadascú surt de les crides que consten a CloudTrail i dels tokens de CloudWatch (28-12-2026).
MEASURED = (
    (date(2026, 11, 1), r"haiku.*inputtoken", {"arseligendi": 0.9700, "acalpere": 0.0300}),
    (date(2026, 11, 1), r"haiku.*outputtoken", {"arseligendi": 0.8752, "acalpere": 0.1248}),
    (date(2026, 12, 1), r"haiku.* eu-mp:", {"acalpere": 1.0}),
)
RULES = 2  # cal pujar-lo quan canvien les regles: el repartiment desat ja no val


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


def shares(month: date, service: str, usage: str) -> dict[str, float]:
    """Quina part d'un consum és de cada projecte, segons les regles. Buit, si no se sap."""
    text = f"{service} {usage}".lower()
    for when, rule, parts in MEASURED:
        if when == month and re.search(rule, text):
            return parts
    return next(({project: 1.0} for rule, project in ONLY_FROM if re.search(rule, text)), {})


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
    for key in list(left):
        for project, part in shares(*key).items():
            # El que ja porta etiqueta compta dins de la part del projecte.
            missing = everything.get(key, 0.0) * part - tagged.get(project, {}).get(key, 0.0)
            deduced = max(0.0, min(missing, left[key]))
            left[key] -= deduced
            lines.append(CostLine(*_place(key, project), deduced, deduced=True))
        lines.append(CostLine(*_place(key, ""), left[key]))
    return tuple(x for x in lines if abs(x.dollars) >= CENT_FRACTION)


def _place(key: Key, project: str) -> tuple[date, str, str, str]:
    month, service, usage = key
    return month, project, service, usage


def months_back(day: date, count: int) -> date:
    """Primer dia del mes, comptant `count` mesos amb l'actual."""
    index = day.year * 12 + day.month - count
    return date(index // 12, index % 12 + 1, 1)
