"""Preposicions: el document «At, in i on sense dubtes», partit en apartats i en test.

El document és `acalpere/phrasal/at-in-on.md`. Per canviar-ne el contingut n'hi ha prou de canviar
aquell fitxer: les pàgines, el test i el que en sap l'assistent en surten directament.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from functools import lru_cache
from importlib.resources import files

from ..domain.study import StudyDocument
from .study_library import DocumentIndex

ANSWERS = ("at", "in", "on", "res")  # «res»: no hi va cap preposició
TEST, SUMMARY = "Posa't a prova", "El full per repassar"
_PREPOSITION = re.compile(
    r"\*\*(at|in|on|to|for|of|with|into|onto|from|about|by|until|like)\*\*", re.IGNORECASE
)
_SOLUTION = re.compile(r"^(\d+)\. \*\*(at|in|on|res)\*\*: (.+) \((\d+)\)$", re.MULTILINE)


@dataclass(frozen=True)
class Question:
    text: str
    answer: str
    why: str
    section: int  # l'apartat que ho explica


@dataclass(frozen=True)
class Translation:
    ca: str
    en: str  # les preposicions, entre claudàtors


@dataclass(frozen=True)
class Section:
    number: int
    title: str
    text: str  # Markdown; les preposicions angleses van entre claudàtors perquè es puguin pintar

    @property
    def plain(self) -> str:
        """El text sense marques, per a l'assistent."""
        return re.sub(r"\*\*|[\[\]]", "", self.text)


@dataclass(frozen=True)
class Guide:
    title: str
    sections: tuple[Section, ...]
    questions: tuple[Question, ...]
    translations: tuple[Translation, ...]

    def section(self, title: str) -> Section:
        return next(s for s in self.sections if s.title == title)


def parse_guide(raw: str) -> Guide:
    head, *parts = re.split(r"^## ", raw, flags=re.MULTILINE)
    sections: list[Section] = []
    questions: tuple[Question, ...] = ()
    translations: tuple[Translation, ...] = ()
    for part in parts:
        heading, _, body = part.partition("\n")
        number, _, title = heading.partition(". ")
        if title.strip() == TEST:
            # Buits, frases per traduir, i les solucions de cada part.
            gaps, phrases, solved, translated = re.split(r"^### .+$", body, flags=re.MULTILINE)
            questions = _questions(gaps, solved)
            translations = _translations(phrases, translated)
        else:
            text = _marked(body.strip())
            sections.append(Section(int(number), title.strip(), text))
    return Guide(head.strip().removeprefix("# "), tuple(sections), questions, translations)


def _marked(text: str) -> str:
    return _PREPOSITION.sub(r"[\1]", text)


def _numbered(text: str) -> dict[str, str]:
    return dict(re.findall(r"^(\d+)\. (.+)$", text, flags=re.MULTILINE))


def _translations(asked: str, solved: str) -> tuple[Translation, ...]:
    texts, found = _numbered(asked), _numbered(solved)
    if not texts or texts.keys() != found.keys():
        raise ValueError("Les frases per traduir i les solucions del document no quadren")
    return tuple(Translation(texts[n], _marked(found[n])) for n in texts)


def _questions(asked: str, solved: str) -> tuple[Question, ...]:
    texts = {n: re.sub("_{3,}", "___", text) for n, text in _numbered(asked).items()}
    found = {n: rest for n, *rest in _SOLUTION.findall(solved)}
    if not texts or texts.keys() != found.keys():
        raise ValueError("El test i les solucions del document no quadren")
    return tuple(
        Question(texts[n], answer, why, int(section)) for n, (answer, why, section) in found.items()
    )


@lru_cache
def guide() -> Guide:
    name = files("acalpere.phrasal").joinpath("at-in-on.md")
    return parse_guide(name.read_text(encoding="utf-8"))


@lru_cache
def guide_index() -> DocumentIndex:
    """El document tal com el busca i l'obre l'assistent (sense el test)."""
    found = guide()
    sections = [{"title": f"{s.number}. {s.title}", "text": s.plain} for s in found.sections]
    return DocumentIndex([StudyDocument(None, "phrasal", found.title, sections=sections)])


def guide_context(query: str) -> str:
    """Els trossos del document que tenen a veure amb una pregunta; buit si no n'hi ha cap."""
    found = [(t, text) for _, t, text in guide_index().search(query, limit=3) if SUMMARY not in t]
    return "\n\n---\n\n".join(f"[{title}]\n{text}" for title, text in found[:2])
