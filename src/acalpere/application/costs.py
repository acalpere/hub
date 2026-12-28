"""Costos d'AWS per projecte. Cada consulta a Cost Explorer es paga, així que se'n desa l'última."""

from __future__ import annotations

import logging
from collections.abc import Callable
from datetime import UTC, datetime, timedelta

from ..domain.costs import AccountCosts, months_back
from ..domain.errors import Unavailable
from ..domain.ports import CostRepository, CostSource

log = logging.getLogger(__name__)

MONTHS = 6
KEEP = timedelta(hours=24)  # AWS actualitza els imports un cop al dia, aproximadament


class CostService:
    def __init__(
        self,
        repo: CostRepository,
        source: CostSource,
        dollars_per_euro: Callable[[], float],
        now: Callable[[], datetime] = lambda: datetime.now(UTC),
    ):
        self._repo = repo
        self._source = source
        self._rate = dollars_per_euro
        self._now = now

    def current(self, refresh: bool = False) -> tuple[AccountCosts, bool]:
        """Els costos i si estan al dia: si AWS no respon, val més ensenyar els últims que res."""
        saved = self._repo.load()
        now = self._now()
        if saved and not refresh and now - saved.fetched_at < KEEP:
            return saved, True
        try:
            costs = self._source.fetch(months_back(now.date(), MONTHS), now)
        except Exception as error:
            log.exception("No s'han pogut llegir els costos d'AWS")
            if saved:
                return saved, False
            raise Unavailable("Ara no es poden llegir els costos d'AWS.") from error
        self._repo.save(costs)
        return costs, True

    def dollars_per_euro(self) -> float:
        return self._rate()
