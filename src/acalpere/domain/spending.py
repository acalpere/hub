"""El que costen els assistents d'estudi durant el període de facturació d'AWS (el mes natural)."""

from __future__ import annotations

from calendar import monthrange
from dataclasses import dataclass
from datetime import date

from .tutor_models import TutorModel

VAT = 0.21  # els preus d'AWS són sense impostos i a la factura hi ha l'IVA
VOICE_PRICE = 16.0  # dòlars per milió de caràcters (Polly, veus neuronals, eu-west-1)
CACHE_WRITE = 1.25  # el que es paga, respecte d'un token d'entrada, per desar-lo a la memòria cau…
CACHE_READ = 0.1  # …i per tornar-lo a llegir


@dataclass(frozen=True)
class Usage:
    """Tokens d'una crida. `tokens_in` no inclou els de la memòria cau, com a l'API."""

    tokens_in: int = 0
    tokens_out: int = 0
    cache_read: int = 0
    cache_write: int = 0

    def dollars(self, model: TutorModel) -> float:
        entry = self.tokens_in + self.cache_read * CACHE_READ + self.cache_write * CACHE_WRITE
        return (entry * model.price_in + self.tokens_out * model.price_out) / 1_000_000


def voice_dollars(chars: int) -> float:
    return chars * VOICE_PRICE / 1_000_000


def billing_period(day: date) -> tuple[date, date]:
    """Primer i últim dia, tots dos inclosos."""
    return day.replace(day=1), day.replace(day=monthrange(day.year, day.month)[1])


@dataclass(frozen=True)
class Parts:
    """En què s'han gastat els euros del període."""

    chat: float
    generated: float  # tests, fitxes, explicacions, glossari i revisió de la memòria
    voice: float
    before: float  # d'abans que l'app ho comptés: no se'n sap el detall


@dataclass(frozen=True)
class Spending:
    euros: float  # amb IVA
    since: date  # des de quan està comptat: posterior a l'inici del període si en falta una part
    until: date  # últim dia del període de facturació
    complete: bool
    questions: int  # consultes al xat dins del període
    questions_since: date  # des de quan es compten
    parts: Parts
    per_question: float | None  # euros de mitjana, amb IVA; None si encara no se n'ha fet cap
