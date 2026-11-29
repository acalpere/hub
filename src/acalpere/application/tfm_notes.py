"""Progrés d'estudi i respostes desades de la secció TFM."""

from __future__ import annotations

from ..domain.aws import LEVELS, SavedAnswer
from ..domain.errors import InvalidInput, NotFound
from ..domain.ports import MarkRepository, SavedRepository

KEY_PREFIXES = ("section:", "concept:", "arch:")


class TfmNotesService:
    def __init__(self, marks: MarkRepository, saved: SavedRepository):
        self._marks = marks
        self._saved = saved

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
