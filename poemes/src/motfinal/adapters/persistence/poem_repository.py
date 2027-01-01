from __future__ import annotations

import json
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from motfinal.adapters.persistence.models import PoemRecitationRecord, PoemRecord
from motfinal.domain.models import Poem, PoemStatus, Recitation


def _aware(value: datetime | None) -> datetime | None:
    # SQLite no conserva la zona horària; tot s'emmagatzema en UTC.
    if value is not None and value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value


# La columna `marks` és JSON: una llista de números (versos) o, si el text és lligat,
# {"prose": true, "marks": [...]}. Així el format no demana cap canvi a la base de dades, i una
# versió anterior del codi que ho llegeixi només perd les marques.
def _load_marks(raw: str | None) -> tuple[tuple[int, ...], bool]:
    try:
        data = json.loads(raw or "[]")
        prose = isinstance(data, dict) and data.get("prose") is True
        numbers = data.get("marks", []) if isinstance(data, dict) else data
        return tuple(sorted({int(n) for n in numbers})), prose
    except (ValueError, TypeError):
        return (), False


def _dump_marks(poem: Poem) -> str:
    marks = list(poem.marks)
    return json.dumps({"prose": True, "marks": marks} if poem.prose else marks)


def _to_domain(record: PoemRecord, recited_at: datetime | None = None) -> Poem:
    marks, prose = _load_marks(record.marks)
    return Poem(
        id=record.id,
        title=record.title,
        body=record.body,
        status=PoemStatus(record.status),
        created_at=_aware(record.created_at),  # type: ignore[arg-type]
        updated_at=_aware(record.updated_at),  # type: ignore[arg-type]
        status_changed_at=_aware(record.status_changed_at),  # type: ignore[arg-type]
        finished_at=_aware(record.finished_at),
        published_at=_aware(record.published_at),
        marks=marks,
        prose=prose,
        recited_at=_aware(recited_at),
        reference_id=record.reference_id,
        author=record.author or "",
        used_at=_aware(record.used_at),
        used_by_id=record.used_by_id,
    )


def _fill(record: PoemRecord, poem: Poem) -> None:
    record.title = poem.title
    record.body = poem.body
    record.status = poem.status.value
    record.created_at = poem.created_at
    record.updated_at = poem.updated_at
    record.status_changed_at = poem.status_changed_at
    record.finished_at = poem.finished_at
    record.published_at = poem.published_at
    record.marks = _dump_marks(poem)
    record.reference_id = poem.reference_id
    record.author = poem.author or None
    record.used_at = poem.used_at
    record.used_by_id = poem.used_by_id


class SqlAlchemyPoemRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def _recited_at(self, poem_id: int | None) -> datetime | None:
        # Només la data: l'àudio no es carrega fins que es vol escoltar.
        return self._session.scalar(
            select(PoemRecitationRecord.recorded_at).where(PoemRecitationRecord.poem_id == poem_id)
        )

    def list(self) -> list[Poem]:
        rows_at = self._session.execute(
            select(PoemRecitationRecord.poem_id, PoemRecitationRecord.recorded_at)
        )
        recited = {poem_id: at for poem_id, at in rows_at}
        rows = self._session.scalars(select(PoemRecord).order_by(PoemRecord.updated_at.desc()))
        return [_to_domain(row, recited.get(row.id)) for row in rows]

    def get(self, poem_id: int) -> Poem | None:
        record = self._session.get(PoemRecord, poem_id)
        return _to_domain(record, self._recited_at(poem_id)) if record else None

    def add(self, poem: Poem) -> Poem:
        record = PoemRecord()
        _fill(record, poem)
        self._session.add(record)
        self._session.commit()
        return _to_domain(record)

    def update(self, poem: Poem) -> Poem | None:
        record = self._session.get(PoemRecord, poem.id)
        if record is None:
            return None
        _fill(record, poem)
        self._session.commit()
        return _to_domain(record, self._recited_at(record.id))

    def delete(self, poem_id: int) -> bool:
        record = self._session.get(PoemRecord, poem_id)
        if record is None:
            return False
        recitation = self._session.get(PoemRecitationRecord, poem_id)
        if recitation is not None:
            self._session.delete(recitation)
        self._session.delete(record)
        self._session.commit()
        return True

    def save_recitation(self, poem_id: int, recitation: Recitation) -> bool:
        if self._session.get(PoemRecord, poem_id) is None:
            return False
        record = self._session.get(PoemRecitationRecord, poem_id)
        if record is None:
            record = PoemRecitationRecord(poem_id=poem_id)
            self._session.add(record)
        record.mime = recitation.mime
        record.audio = recitation.audio
        record.recorded_at = recitation.recorded_at
        self._session.commit()
        return True

    def recitation(self, poem_id: int) -> Recitation | None:
        record = self._session.get(PoemRecitationRecord, poem_id)
        if record is None:
            return None
        return Recitation(record.mime, bytes(record.audio), _aware(record.recorded_at))  # type: ignore[arg-type]

    def delete_recitation(self, poem_id: int) -> bool:
        record = self._session.get(PoemRecitationRecord, poem_id)
        if record is None:
            return False
        self._session.delete(record)
        self._session.commit()
        return True
