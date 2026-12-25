"""Quant porten gastat els assistents d'estudi aquest mes, comptat a cada resposta."""

from __future__ import annotations

import logging
from collections.abc import Callable
from datetime import UTC, date, datetime, timedelta

from ..domain.ports import SpendingRepository
from ..domain.spending import VAT, Spending, Usage, billing_period, voice_dollars
from ..domain.tutor_models import TutorModel

log = logging.getLogger(__name__)

BEFORE = "abans"  # el que ja s'havia gastat el mes que es va començar a comptar
VOICE = "veu"
CHAT = ":xat"  # les consultes del xat van a part dels tests, les fitxes…: en surt el preu mitjà
RECENT = timedelta(days=30)


def _today() -> date:
    return datetime.now(UTC).date()  # AWS tanca el mes en hora UTC


class SpendingService:
    def __init__(
        self,
        repo: SpendingRepository,
        dollars_per_euro: Callable[[], float],
        earlier: Callable[[date], float | None] = lambda _: None,
        today: Callable[[], date] = _today,
    ):
        self._repo = repo
        self._rate = dollars_per_euro
        self._earlier = earlier  # dòlars gastats des d'un dia segons AWS, o None si no se sap
        self._today = today

    def answered(self, model: TutorModel, usage: Usage, turn: int | None = None) -> None:
        """`turn`: quina crida és dins d'una consulta del xat (0, la primera), o None."""
        if turn is None:
            self._add(model.key, usage.dollars(model))
        else:
            self._add(model.key + CHAT, usage.dollars(model), questions=int(turn == 0))

    def read_aloud(self, chars: int) -> None:
        self._add(VOICE, voice_dollars(chars))

    def _add(self, item: str, dollars: float, questions: int = 0) -> None:
        if not dollars:
            return
        try:
            self._repo.add(self._today(), item, dollars, questions)
        except Exception:  # comptar no ha d'espatllar mai una resposta
            log.exception("No s'ha pogut apuntar el cost de %s", item)

    def current(self, chosen: str = "") -> Spending:
        """`chosen`: la clau del model triat, per dir què costa una consulta amb aquell."""
        start, end = billing_period(self._today())
        self._recover(start)
        counted_from = self._repo.first_day()
        complete = self._repo.has(BEFORE) or (counted_from is not None and counted_from < start)
        since = start if complete else max(counted_from or self._today(), start)
        to_euros = (1 + VAT) / self._rate()
        euros = self._repo.total(start, end) * to_euros
        question = self._question(chosen)
        return Spending(
            round(euros, 4),
            since,
            end,
            complete,
            sum(row[2] for row in self._repo.questions(start)),
            max(self._repo.first_question_day() or self._today(), start),
            None if question is None else round(question * to_euros, 5),
        )

    def _question(self, chosen: str) -> float | None:
        """Mitjana del model triat o, si encara no ha respost mai, de l'últim que ho ha fet."""
        rows = self._repo.questions(self._today() - RECENT)
        row = next((r for r in rows if r[0] == chosen + CHAT), rows[0] if rows else None)
        return row and row[1] / row[2]

    def _recover(self, start: date) -> None:
        """La primera vegada, hi afegeix el que ja s'havia gastat abans de començar a comptar."""
        first = self._repo.first_day()
        if self._repo.has(BEFORE) or (first is not None and first < start):
            return
        spent = self._earlier(start)
        if spent is not None:
            counted = self._repo.total(start, self._today())
            self._repo.add_once(start, BEFORE, max(0.0, spent - counted))
