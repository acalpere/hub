"""Glossari de les apps d'estudi: termes amb una explicació molt breu."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass

# Seccions amb glossari. Una app d'estudi nova només ha d'afegir-se aquí (i, si en vol, un JSON
# amb els termes inicials a acalpere/glossary/).
SECTIONS = {
    "tfm": "el TFM Arseligendi (ciència de dades, extracció d'informació i cerca)",
    "aws": "Amazon Web Services i l'examen de Solutions Architect",
    "gci": "les oposicions GSI A2 de l'Administració de l'Estat (dret i informàtica)",
    "phrasal": "phrasal verbs anglesos i la gramàtica per fer-los servir bé",
    "prepositions": "les preposicions angleses i les expressions que en porten",
}


@dataclass(frozen=True)
class GlossaryTerm:
    term: str
    meaning: str
    aliases: tuple[str, ...] = ()  # altres maneres d'escriure'l (només els termes inicials)
    hidden: bool = False  # un terme inicial que l'usuari ha tret


def term_key(text: str) -> str:
    """Clau per comparar termes: «NDCG@5», «ndcg@5» i «Zero-shot», «zero shot» són el mateix."""
    plain = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))
    return re.sub(r"[^\w@#+]|_", "", plain.lower())
