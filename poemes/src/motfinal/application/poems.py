from __future__ import annotations

from collections.abc import Callable
from dataclasses import replace
from datetime import UTC, datetime

from motfinal.application.ports import PoemRepository
from motfinal.domain.models import Poem, PoemStatus, Recitation


class PoemNotFound(Exception):
    pass


class InvalidRecitation(ValueError):
    pass


class InvalidReference(ValueError):
    pass


MAX_RECITATION_BYTES = 4 * 1024 * 1024  # ~8 min d'Opus a 64 kbps; cap dins del límit de la Lambda


def _now() -> datetime:
    return datetime.now(UTC)


def provisional_title(body: str, limit: int = 60) -> str:
    """Títol provisional: el primer vers no buit, retallat i sense puntuació final."""
    for line in body.splitlines():
        verse = " ".join(line.split()).strip(" ,;:.!?…-—")
        if verse:
            if len(verse) > limit:
                verse = verse[: limit - 1].rsplit(" ", 1)[0] + "…"
            return verse
    return "Sense títol"


class ManagePoems:
    """Casos d'ús dels poemes: crear, desar, canviar d'estat i esborrar."""

    def __init__(self, repository: PoemRepository, clock: Callable[[], datetime] = _now) -> None:
        self._repository = repository
        self._clock = clock

    def list(self) -> list[Poem]:
        return self._repository.list()

    def get(self, poem_id: int) -> Poem:
        poem = self._repository.get(poem_id)
        if poem is None:
            raise PoemNotFound(poem_id)
        return poem

    def create(
        self,
        title: str,
        body: str,
        status: PoemStatus,
        marks: tuple[int, ...] = (),
        prose: bool = False,
    ) -> Poem:
        if status is PoemStatus.REFERENCE:
            # Una referència sempre penja d'un poema: es crea amb add_reference.
            status = PoemStatus.IN_PROGRESS
        now = self._clock()
        poem = Poem(
            title=title.strip() or provisional_title(body),
            body=body,
            status=status,
            created_at=now,
            updated_at=now,
            status_changed_at=now,
            finished_at=now if status is PoemStatus.FINISHED else None,
            published_at=now if status is PoemStatus.PUBLISHED else None,
            marks=tuple(sorted(set(marks))),
            prose=prose,
        )
        return self._repository.add(poem)

    def save(
        self,
        poem_id: int,
        title: str,
        body: str,
        status: PoemStatus,
        marks: tuple[int, ...] | None = None,
        prose: bool | None = None,
    ) -> Poem:
        current = self.get(poem_id)
        now = self._clock()
        changes: dict[str, object] = {
            "title": title.strip() or provisional_title(body),
            "body": body,
            "updated_at": now,
        }
        if marks is not None:
            changes["marks"] = tuple(sorted(set(marks)))
        if prose is not None:
            changes["prose"] = prose
        # Una referència no canvia d'estat, i un poema no es converteix en referència desant-lo.
        if PoemStatus.REFERENCE in (status, current.status):
            status = current.status
        if status is not current.status:
            changes["status"] = status
            changes["status_changed_at"] = now
            if status is PoemStatus.FINISHED:
                changes["finished_at"] = now
            elif status is PoemStatus.PUBLISHED:
                changes["published_at"] = now
        updated = self._repository.update(replace(current, **changes))
        if updated is None:
            raise PoemNotFound(poem_id)
        return updated

    def delete(self, poem_id: int) -> None:
        poem = self.get(poem_id)
        if poem.status is PoemStatus.REFERENCE:
            self._unlink(poem_id)
        # La referència d'un poema esborrat queda al repositori, marcada com a utilitzada.
        if not self._repository.delete(poem_id):
            raise PoemNotFound(poem_id)

    def _unlink(self, reference_id: int) -> None:
        for parent in self._repository.list():
            if parent.reference_id == reference_id:
                self._repository.update(replace(parent, reference_id=None))

    # ---- Repositori de poemes de referència ----
    def references(self) -> list[Poem]:
        return [p for p in self._repository.list() if p.status is PoemStatus.REFERENCE]

    def reference(self, reference_id: int) -> Poem:
        reference = self.get(reference_id)
        if reference.status is not PoemStatus.REFERENCE:
            raise PoemNotFound(reference_id)
        return reference

    def create_reference(self, title: str, author: str, body: str, used: bool = False) -> Poem:
        now = self._clock()
        return self._repository.add(
            Poem(
                title=title.strip() or (provisional_title(body) if body.strip() else "Referència"),
                body=body,
                status=PoemStatus.REFERENCE,
                created_at=now,
                updated_at=now,
                status_changed_at=now,
                author=" ".join(author.split()),
                used_at=now if used else None,
            )
        )

    def update_reference(
        self, reference_id: int, title: str, author: str, body: str, used: bool | None = None
    ) -> Poem:
        current = self.reference(reference_id)
        changes: dict[str, object] = {
            "title": title.strip() or provisional_title(body),
            "author": " ".join(author.split()),
            "body": body,
            "updated_at": self._clock(),
        }
        if used is not None and used != (current.used_at is not None):
            changes["used_at"] = self._clock() if used else None
            if not used:
                changes["used_by_id"] = None
        updated = self._repository.update(replace(current, **changes))
        if updated is None:
            raise PoemNotFound(reference_id)
        return updated

    def delete_reference(self, reference_id: int) -> None:
        self.reference(reference_id)
        self.delete(reference_id)

    def _check_can_link(self, poem: Poem) -> None:
        if poem.status is PoemStatus.REFERENCE:
            raise InvalidReference("Una referència no pot tenir una altra referència.")
        if poem.reference_id is not None and self._repository.get(poem.reference_id):
            raise InvalidReference("Aquest poema ja té un poema de referència.")

    def add_reference(self, poem_id: int, title: str, body: str, author: str = "") -> Poem:
        """Escriu una referència nova per al poema: entra al repositori ja com a utilitzada."""
        poem = self.get(poem_id)
        self._check_can_link(poem)
        reference = self.create_reference(title, author, body, used=True)
        reference = self._repository.update(replace(reference, used_by_id=poem.id)) or reference
        self._repository.update(replace(poem, reference_id=reference.id))
        return reference

    def use_reference(self, poem_id: int, reference_id: int) -> Poem:
        """Tria una referència del repositori per al poema (només si no s'ha fet servir mai)."""
        poem = self.get(poem_id)
        self._check_can_link(poem)
        reference = self.reference(reference_id)
        if reference.used_at is not None and reference.used_by_id != poem.id:
            raise InvalidReference("Aquesta referència ja s'ha fet servir per a un altre poema.")
        used = replace(reference, used_at=reference.used_at or self._clock(), used_by_id=poem.id)
        reference = self._repository.update(used) or used
        self._repository.update(replace(poem, reference_id=reference.id))
        return reference

    def remove_reference(self, poem_id: int) -> None:
        """Tanca la referència del poema: es treu l'enllaç i la referència queda al repositori,
        marcada com a utilitzada per aquest poema."""
        poem = self.get(poem_id)
        if poem.reference_id is None:
            raise PoemNotFound(poem_id)
        self._repository.update(replace(poem, reference_id=None))

    def recite(self, poem_id: int, mime: str, audio: bytes) -> Poem:
        """Desa el recitat del poema; substitueix l'anterior (només es guarda el darrer)."""
        mime = mime.split(";", 1)[0].strip().lower()
        if not mime.startswith("audio/") or len(mime) > 80:
            raise InvalidRecitation("El recitat ha de ser un àudio.")
        if not audio:
            raise InvalidRecitation("La gravació és buida.")
        if len(audio) > MAX_RECITATION_BYTES:
            raise InvalidRecitation("La gravació és massa llarga (màxim uns 8 minuts).")
        if not self._repository.save_recitation(poem_id, Recitation(mime, audio, self._clock())):
            raise PoemNotFound(poem_id)
        return self.get(poem_id)

    def recitation(self, poem_id: int) -> Recitation:
        recitation = self._repository.recitation(poem_id)
        if recitation is None:
            raise PoemNotFound(poem_id)
        return recitation

    def forget_recitation(self, poem_id: int) -> None:
        if not self._repository.delete_recitation(poem_id):
            raise PoemNotFound(poem_id)
