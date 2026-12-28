"""El calaix de sastre: les respostes de l'assistent que l'usuari ha volgut conservar."""

from __future__ import annotations

from ..domain.aws import SavedAnswer
from ..domain.errors import InvalidInput, NotFound
from ..domain.ports import SavedRepository


class Drawer:
    _saved: SavedRepository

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
