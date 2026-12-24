"""Quin model fan servir els assistents d'estudi: n'hi ha un de sol per a totes les apps."""

from __future__ import annotations

from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

from ..domain.errors import InvalidInput
from ..domain.ports import TutorModelRepository
from ..domain.tutor_models import BY_KEY, DEFAULT_MODEL, MODELS, TutorModel, stand_ins


class TutorModelService:
    def __init__(self, repo: TutorModelRepository):
        self._repo = repo
        # Si el proveïdor deixa fer servir un model ara mateix; es connecta a bootstrap.
        self.is_open: Callable[[TutorModel], bool] = lambda _: True

    def all(self) -> tuple[TutorModel, ...]:
        return MODELS

    def current(self) -> TutorModel:
        """El triat; si no se n'ha triat cap (o ja no existeix), el de per defecte."""
        return BY_KEY.get(self._repo.get() or "", BY_KEY[DEFAULT_MODEL])

    def status(self) -> tuple[set[str], TutorModel]:
        """Els models oberts en aquest compte i el que respon de debò, que pot ser un substitut."""
        with ThreadPoolExecutor(len(MODELS)) as pool:
            checks = zip(MODELS, pool.map(self.is_open, MODELS), strict=True)
            open_now = {model.key for model, ok in checks if ok}
        chosen = self.current()
        answering = next((m for m in (chosen, *stand_ins(chosen)) if m.key in open_now), chosen)
        return open_now, answering

    def choose(self, key: str) -> TutorModel:
        if key not in BY_KEY:
            raise InvalidInput("Aquest model no és a la llista")
        self._repo.set(key)
        return BY_KEY[key]
