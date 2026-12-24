"""Phrasal verbs: els verbs, el repàs espaiat i com es comprova que surten en una frase."""

from __future__ import annotations

import re
from dataclasses import dataclass, field, replace
from datetime import date, timedelta

# Dies fins al repàs següent segons la caixa. A partir de KNOWN, el verb compta com a sabut.
DAYS = (0, 1, 3, 7, 16, 35)
KNOWN = 4
GROUPS = ("up", "out", "off", "down", "on", "in", "back", "away", "over", "altres")
TYPES = ("S", "N", "I")  # separable, no separable, sense objecte
PLACES = {"no": 0, "sona": 1, "si": KNOWN}  # el que es respon a «Quins em sé?»


@dataclass(frozen=True)
class PhrasalVerb:
    verb: str
    forms: tuple[str, ...]  # give, gives, gave, given, giving
    group: str
    type: str
    meaning: str
    examples: tuple[dict, ...]  # {"en": "I [gave up] coffee.", "ca": "Vaig deixar el cafè."}
    own: bool = False  # l'ha afegit l'usuari

    @property
    def key(self) -> str:
        return verb_key(self.verb)

    @property
    def particles(self) -> tuple[str, ...]:
        return tuple(self.verb.split()[1:])


@dataclass(frozen=True)
class PhrasalCard:
    key: str
    box: int
    due: date
    seen: int = 0  # vegades que s'ha practicat
    started: date | None = None  # el primer dia que es va practicar


def verb_key(verb: str) -> str:
    return "-".join(re.findall(r"[a-z]+", verb.lower()))


def place(key: str, answer: str, today: date, card: PhrasalCard | None = None) -> PhrasalCard:
    """On va un verb quan l'usuari diu si el sap. Els que no sap es poden practicar avui mateix."""
    box = PLACES[answer]
    due = today + timedelta(days=DAYS[box] if box >= KNOWN else 0)
    return replace(card or PhrasalCard(key, box, due), box=box, due=due)


def review(key: str, right: bool, today: date, card: PhrasalCard | None = None) -> PhrasalCard:
    """Un encert puja una caixa, però només si tocava repassar-lo: practicar-lo deu vegades el
    mateix dia no el fa sabut. Una errada el torna a la primera caixa."""
    card = card or PhrasalCard(key, 0, today)
    box, due = card.box, card.due
    if not right:
        box, due = 1, today + timedelta(days=1)
    elif card.due <= today:
        box = min(card.box + 1, len(DAYS) - 1)
        due = today + timedelta(days=DAYS[box])
    return PhrasalCard(key, box, due, card.seen + 1, card.started or today)


def marked(example: str) -> list[str]:
    """Les paraules del verb dins d'un exemple: «Can you [pick] me [up]?» → pick, up."""
    return " ".join(re.findall(r"\[([^\[\]]+)\]", example)).lower().split()


def valid_example(verb: PhrasalVerb, example: object) -> bool:
    if not isinstance(example, dict):
        return False
    en, ca = example.get("en"), example.get("ca")
    if not (isinstance(en, str) and isinstance(ca, str) and ca.strip() and len(en + ca) <= 400):
        return False
    words = marked(en)
    return bool(words) and words[0] in verb.forms and tuple(words[1:]) == verb.particles


def mentions(verb: PhrasalVerb, words: list[str]) -> bool:
    """El verb surt al text, en qualsevol temps i amb quatre paraules al mig com a màxim."""
    for at, word in enumerate(words):
        if word not in verb.forms:
            continue
        here = at
        for n, particle in enumerate(verb.particles):
            reach = words[here + 1 : here + (2 if n else 6)]
            if particle not in reach:
                break
            here += 1 + reach.index(particle)
        else:
            return True
    return False


@dataclass(frozen=True)
class PhrasalList:
    verbs: list[PhrasalVerb]
    cards: dict[str, PhrasalCard] = field(default_factory=dict)
