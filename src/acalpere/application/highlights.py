"""Subratllats de l'usuari a qualsevol pàgina del hub (es desen fins que els treu)."""

from __future__ import annotations

import re

from ..domain.aws import Highlight
from ..domain.errors import InvalidInput, NotFound
from ..domain.ports import HighlightRepository

# El camí de la pàgina; al final, «#assistent» (text de l'assistent) o «#finestra» (d'un pop-up).
PAGE = re.compile(r"/[A-Za-z0-9/_.~%-]{0,198}(#(assistent|finestra))?")
MAX_TEXT = 600


class HighlightService:
    def __init__(self, repo: HighlightRepository):
        self._repo = repo

    def list(self, user_id: int) -> list[Highlight]:
        return self._repo.for_user(user_id)

    def add(self, user_id: int, page: str, text: str, part: int = 0) -> Highlight:
        text = " ".join(text.split())
        if not PAGE.fullmatch(page):
            raise InvalidInput("Pàgina no vàlida")
        if len(text) < 2 or len(text) > MAX_TEXT:
            raise InvalidInput(f"Subratlla entre 2 i {MAX_TEXT} caràcters")
        if part < 0:
            raise InvalidInput("Posició no vàlida")
        same = [h for h in self._repo.for_user(user_id) if h.topic == page and h.text == text]
        if any(h.part == part for h in same):
            raise InvalidInput("Això ja està subratllat")
        return self._repo.add(user_id, Highlight(None, page, part, text))

    def delete(self, user_id: int, highlight_id: int) -> None:
        if not self._repo.delete(user_id, highlight_id):
            raise NotFound("Subratllat no trobat")
