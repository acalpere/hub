"""Índex d'apartats que el model pot obrir pel seu compte.

Serveix per a qualsevol app d'estudi i per a més d'un document: un apartat és un dict amb `title`,
`text` i, si cal, `document`.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable, Sequence

MAX_READ = 20000  # caràcters que se li donen cada vegada que obre apartats


def _norm(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", plain.lower()).strip()


class SectionIndex:
    def __init__(self, sections: Iterable[dict]):
        self._sections = list(sections)

    @staticmethod
    def _name(section: dict) -> str:
        """El nom amb què surt a l'índex; si hi ha més d'un document, porta el del document."""
        document = section.get("document")
        return f"{document} › {section['title']}" if document else str(section["title"])

    def index(self) -> str:
        """Tots els apartats, en ordre: el que el model pot obrir."""
        return "\n".join(self._name(s) for s in self._sections)

    def read(self, wanted: Sequence[str]) -> str:
        """El text dels apartats demanats pel número o pel títol; un capítol inclou els seus."""
        blocks: list[str] = []
        size = 0
        for item in wanted:
            found = self._find(item)
            if not found:
                blocks.append(f"«{item[:100]}» no és a l'índex.")
            for section in found:
                block = f"APARTAT: {self._name(section)}\n{section.get('text', '')}".strip()
                if block in blocks:
                    continue
                if size and size + len(block) > MAX_READ:
                    blocks.append(f"«{self._name(section)}» no hi cap: demana'l a part.")
                    continue
                blocks.append(block)
                size += len(block)
        return "\n\n---\n\n".join(blocks) or "No has demanat cap apartat."

    def _find(self, item: str) -> list[dict]:
        document, _, title = item.rpartition("›")
        inside = _norm(document)
        among = [s for s in self._sections if _norm(str(s.get("document") or "")) == inside]
        if not inside:  # sense dir el document, val per a tots
            among = self._sections
        number = re.match(r"\s*(?:apartat|cap[ií]tol)?\s*(\d+(?:\.\d+)*)", title.lower())
        if number:
            n = re.escape(number.group(1))
            return [s for s in among if re.match(rf"{n}[.\s]", str(s["title"]))]
        name = _norm(title)
        return [s for s in among if name and _norm(str(s["title"])).startswith(name)]
