"""Progrés d'estudi i respostes desades de la secció GCI."""

from __future__ import annotations

import re

from ..domain.aws import LEVELS, Highlight, SavedAnswer
from ..domain.errors import InvalidInput, NotFound
from ..domain.ports import HighlightRepository, MarkRepository, SavedRepository

KEY_PREFIXES = ("topic:",)
TOPIC_SLUG = re.compile(r"b[1-4]-t\d{1,2}")
MAX_HIGHLIGHT = 600


class GciNotesService:
    def __init__(
        self,
        marks: MarkRepository,
        saved: SavedRepository,
        highlights: HighlightRepository | None = None,
    ):
        self._marks = marks
        self._saved = saved
        self._highlights = highlights

    def marks(self, user_id: int) -> dict[str, int]:
        return self._marks.for_user(user_id)

    def set_mark(self, user_id: int, key: str, level: int) -> None:
        if not key.startswith(KEY_PREFIXES) or len(key) > 100:
            raise InvalidInput("Fitxa no vàlida")
        if level != 0 and level not in LEVELS:
            raise InvalidInput("Nivell no vàlid")
        self._marks.set(user_id, key, level)

    def saved(self, user_id: int) -> list[SavedAnswer]:
        return self._saved.for_user(user_id)

    def save_answer(self, user_id: int, question: str, answer: str) -> SavedAnswer:
        question, answer = " ".join(question.split()), answer.strip()
        if not question or not answer:
            raise InvalidInput("Falta la pregunta o la resposta")
        return self._saved.add(user_id, SavedAnswer(None, question[:300], answer[:12000]))

    def delete_saved(self, user_id: int, saved_id: int) -> None:
        if not self._saved.delete(user_id, saved_id):
            raise NotFound("Fitxa no trobada")

    def highlights(self, user_id: int) -> list[Highlight]:
        return self._highlights.for_user(user_id) if self._highlights else []

    def add_highlight(self, user_id: int, topic: str, part: int, text: str) -> Highlight:
        text = " ".join(text.split())
        if not TOPIC_SLUG.fullmatch(topic) or not 0 <= part < 40:
            raise InvalidInput("Tema no vàlid")
        if len(text) < 2 or len(text) > MAX_HIGHLIGHT:
            raise InvalidInput(f"Subratlla entre 2 i {MAX_HIGHLIGHT} caràcters")
        if self._highlights is None:
            raise InvalidInput("Els subratllats no estan disponibles")
        return self._highlights.add(user_id, Highlight(None, topic, part, text))

    def delete_highlight(self, user_id: int, highlight_id: int) -> None:
        if self._highlights is None or not self._highlights.delete(user_id, highlight_id):
            raise NotFound("Subratllat no trobat")
