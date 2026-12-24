"""Quin model fan servir els assistents d'estudi: n'hi ha un de sol per a totes les apps."""

from __future__ import annotations

from ..domain.errors import InvalidInput
from ..domain.ports import TutorModelRepository
from ..domain.tutor_models import BY_KEY, DEFAULT_MODEL, MODELS, TutorModel


class TutorModelService:
    def __init__(self, repo: TutorModelRepository):
        self._repo = repo

    def all(self) -> tuple[TutorModel, ...]:
        return MODELS

    def current(self) -> TutorModel:
        """El triat; si no se n'ha triat cap (o ja no existeix), el de per defecte."""
        return BY_KEY.get(self._repo.get() or "", BY_KEY[DEFAULT_MODEL])

    def choose(self, key: str) -> TutorModel:
        if key not in BY_KEY:
            raise InvalidInput("Aquest model no és a la llista")
        self._repo.set(key)
        return BY_KEY[key]
