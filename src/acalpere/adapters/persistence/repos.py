"""Implementacions SQLAlchemy dels ports de repositori."""

from __future__ import annotations

import json
from dataclasses import asdict, fields
from datetime import UTC, date, datetime

from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import defer, sessionmaker

from ...domain.aws import CustomNeed, ExamMiss, Highlight, SavedAnswer
from ...domain.calendar import (
    Assignacio,
    Germa,
    HistoryEntry,
    LastModification,
    Modalitat,
)
from ...domain.costs import RULES, AccountCosts, Charge, CostLine
from ...domain.cyrano import Line, Revision
from ...domain.glossary import GlossaryTerm
from ...domain.hub import Access, Agent, Site
from ...domain.identity import Content, Passkey, Profile, User
from ...domain.inheritance import Fill, Finca, Missatge, Parametres, Pis
from ...domain.phrasal import PhrasalCard
from ...domain.ports import Cipher
from ...domain.study import StudyDocument
from ...domain.tfm import DerivedPart, MemoryVersion
from ...domain.verses import Verse, VerseSettings
from . import models as m


def _now() -> datetime:
    return datetime.now().astimezone()


def _to(cls, row, **rename):
    """Dataclass del domini a partir d'una fila, amb camps que coincideixen pel nom."""
    values = {}
    for f in fields(cls):
        values[f.name] = getattr(row, rename.get(f.name, f.name))
    return cls(**values)


class SqlUserRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    @staticmethod
    def _user(row: m.UserRow) -> User:
        return _to(User, row)

    def get(self, user_id: int) -> User | None:
        with self._sf() as s:
            row = s.get(m.UserRow, user_id)
            return self._user(row) if row else None

    def by_username(self, username: str) -> User | None:
        with self._sf() as s:
            row = s.scalar(
                select(m.UserRow).where(func.lower(m.UserRow.username) == username.lower())
            )
            return self._user(row) if row else None

    def list(self) -> list[User]:
        with self._sf() as s:
            return [self._user(r) for r in s.scalars(select(m.UserRow).order_by(m.UserRow.id))]

    def add(
        self, username: str, password_hash: str, role: str, profile: Profile | None = None
    ) -> User:
        p = profile or Profile()
        with self._sf.begin() as s:
            row = m.UserRow(
                username=username,
                password_hash=password_hash,
                role=role,
                first_name=p.first_name or None,
                last_name=p.last_name or None,
                email=p.email or None,
                phone=p.phone or None,
            )
            s.add(row)
            s.flush()
            return self._user(row)

    def update(self, user_id: int, username: str, role: str, profile: Profile) -> None:
        with self._sf.begin() as s:
            row = s.get(m.UserRow, user_id)
            if row:
                row.username, row.role = username, role
                row.first_name = profile.first_name or None
                row.last_name = profile.last_name or None
                row.email = profile.email or None
                row.phone = profile.phone or None

    def set_password(self, user_id: int, password_hash: str) -> None:
        with self._sf.begin() as s:
            row = s.get(m.UserRow, user_id)
            if row:
                row.password_hash = password_hash

    def set_role(self, user_id: int, role: str) -> None:
        with self._sf.begin() as s:
            row = s.get(m.UserRow, user_id)
            if row:
                row.role = role

    def set_totp_secret(self, user_id: int, secret: str | None) -> None:
        with self._sf.begin() as s:
            row = s.get(m.UserRow, user_id)
            if row:
                row.totp_secret = secret


class SqlPasskeyRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def for_user(self, user_id: int) -> list[Passkey]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.PasskeyRow)
                .where(m.PasskeyRow.user_id == user_id)
                .order_by(m.PasskeyRow.id)
            )
            return [_to(Passkey, r) for r in rows]

    def by_credential_id(self, credential_id: str) -> Passkey | None:
        with self._sf() as s:
            row = s.scalar(select(m.PasskeyRow).where(m.PasskeyRow.credential_id == credential_id))
            return _to(Passkey, row) if row else None

    def add(self, passkey: Passkey) -> Passkey:
        with self._sf.begin() as s:
            row = m.PasskeyRow(
                user_id=passkey.user_id,
                credential_id=passkey.credential_id,
                public_key=passkey.public_key,
                sign_count=passkey.sign_count,
                label=passkey.label,
            )
            s.add(row)
            s.flush()
            return _to(Passkey, row)

    def set_sign_count(self, passkey_id: int, sign_count: int) -> None:
        with self._sf.begin() as s:
            row = s.get(m.PasskeyRow, passkey_id)
            if row:
                row.sign_count = sign_count

    def delete(self, user_id: int, passkey_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.PasskeyRow, passkey_id)
            if row is None or row.user_id != user_id:
                return False
            s.delete(row)
            return True


class SqlContentRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def list(self) -> list[Content]:
        with self._sf() as s:
            return [
                Content(r.id, r.name, r.url, tuple(r.roles.split(",")), r.position)
                for r in s.scalars(
                    select(m.ContentRow).order_by(m.ContentRow.position, m.ContentRow.id)
                )
            ]


class SqlCalendarRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    @staticmethod
    def _assignacio(r: m.AssignacioRow) -> Assignacio:
        return Assignacio(
            r.id, r.data_assignacio, r.germa_id, r.modalitat_id, r.creat_per, r.modificat_per,
            r.data_creacio, r.data_modificacio,
        )  # fmt: skip

    def germans(self) -> list[Germa]:
        with self._sf() as s:
            rows = s.scalars(select(m.GermaRow).where(m.GermaRow.actiu).order_by(m.GermaRow.id))
            return [_to(Germa, r) for r in rows]

    def modalitats(self) -> list[Modalitat]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.ModalitatRow).where(m.ModalitatRow.actiu).order_by(m.ModalitatRow.id)
            )
            return [_to(Modalitat, r) for r in rows]

    def assignacions(self) -> list[Assignacio]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.AssignacioRow).order_by(
                    m.AssignacioRow.data_assignacio, m.AssignacioRow.id
                )
            )
            return [self._assignacio(r) for r in rows]

    def assignacions_on(self, day: date) -> list[Assignacio]:
        with self._sf() as s:
            rows = s.scalars(select(m.AssignacioRow).where(m.AssignacioRow.data_assignacio == day))
            return [self._assignacio(r) for r in rows]

    def _touch(self, s) -> None:
        state = s.get(m.CalendarStateRow, 1)
        if state is None:
            s.add(m.CalendarStateRow(id=1, timestamp=_now()))
        else:
            state.timestamp = _now()

    def add(self, assignacio: Assignacio, entry: HistoryEntry) -> Assignacio:
        with self._sf.begin() as s:
            row = m.AssignacioRow(
                data_assignacio=assignacio.data,
                germa_id=assignacio.germa_id,
                modalitat_id=assignacio.modalitat_id,
                creat_per=assignacio.creat_per,
            )
            s.add(row)
            s.flush()
            s.add(
                m.HistorialRow(
                    assignacio_id=row.id,
                    data_assignacio=entry.data,
                    germa_id=entry.germa_id,
                    modalitat_id=entry.modalitat_id,
                    accio=entry.accio,
                    usuari_canvi=entry.usuari_id,
                    detalls_canvi=entry.detalls,
                )
            )
            self._touch(s)
            return self._assignacio(row)

    def remove(self, items: list[Assignacio], by: int | None, details: str) -> int:
        ids = [a.id for a in items if a.id is not None]
        if not ids:
            return 0
        with self._sf.begin() as s:
            for a in items:
                s.add(
                    m.HistorialRow(
                        assignacio_id=None,
                        data_assignacio=a.data,
                        germa_id=a.germa_id,
                        modalitat_id=a.modalitat_id,
                        accio="DELETE",
                        usuari_canvi=by,
                        detalls_canvi=details,
                    )
                )
            result = s.execute(delete(m.AssignacioRow).where(m.AssignacioRow.id.in_(ids)))
            self._touch(s)
            return result.rowcount

    def last_modification(self) -> LastModification | None:
        with self._sf() as s:
            state = s.get(m.CalendarStateRow, 1)
            if state is None:
                return None
            last = s.scalar(
                select(m.AssignacioRow).order_by(m.AssignacioRow.data_modificacio.desc())
            )
            germa = s.get(m.GermaRow, last.creat_per) if last and last.creat_per else None
            return LastModification(state.timestamp, germa.nom if germa else "Usuari")

    def history(self, limit: int) -> list[HistoryEntry]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.HistorialRow)
                .order_by(m.HistorialRow.data_canvi.desc(), m.HistorialRow.id.desc())
                .limit(limit)
            )
            return [
                HistoryEntry(
                    r.accio,
                    r.data_assignacio,
                    r.germa_id,
                    r.modalitat_id,
                    r.assignacio_id,
                    r.usuari_canvi,
                    r.detalls_canvi,
                    r.id,
                    r.data_canvi,
                )  # fmt: skip
                for r in rows
            ]


# Camps d'herència que es desen xifrats (a `dades`). Només queden en clar els codis (claus
# primàries sense significat) i les claus foranes de `parametres`.
_SEALED = {
    m.FillRow: ("nom", "comentari", "dia_i_hora"),
    m.FincaRow: ("nom", "taxacio", "comunitat", "comunitat2"),
    m.PisRow: (
        "fill_codi", "finca_codi", "pis", "porta", "nom", "taxacio", "taxacio2", "rendiment",
        "rendiment2", "prorrateig", "prorrateig2", "actual", "proposta_pere", "proposta_jordi",
        "proposta_rosamaria",
    ),
    m.ParametresRow: ("vol", "valor_vol", "llivia", "taxacio"),
    m.MissatgeRow: ("autor", "text", "dia_i_hora"),
}  # fmt: skip


def _blank(column):
    """Valor neutre per a una columna en clar ja xifrada (les NOT NULL no poden quedar a nul)."""
    if column.nullable:
        return None
    return {"Integer": 0, "Boolean": False}.get(type(column.type).__name__, "")


class _Sealed:
    """Lectura i escriptura transparents de les dades xifrades d'una fila d'herència."""

    def __init__(self, cipher: Cipher):
        self._cipher = cipher

    def data(self, row) -> dict:
        fields_ = _SEALED[type(row)]
        if row.dades:
            context = type(row).__tablename__
            return json.loads(self._cipher.decrypt(row.dades, context))
        return {f: getattr(row, f) for f in fields_}  # encara sense xifrar (abans de seal_all)

    def load(self, cls, row):
        values = {f.name: getattr(row, f.name) for f in fields(cls)}
        values.update(self.data(row))
        if isinstance(values.get("dia_i_hora"), str):
            values["dia_i_hora"] = datetime.fromisoformat(values["dia_i_hora"])
        return cls(**values)

    def save(self, row, **changes) -> None:
        data = self.data(row) | changes
        text = json.dumps(data, default=lambda o: o.isoformat())
        row.dades = self._cipher.encrypt(text, type(row).__tablename__)
        for name in _SEALED[type(row)]:
            setattr(row, name, _blank(type(row).__table__.c[name]))


class SqlInheritanceRepository:
    def __init__(self, sf: sessionmaker, cipher: Cipher):
        self._sf = sf
        self._sealed = _Sealed(cipher)

    def fills(self) -> list[Fill]:
        with self._sf() as s:
            rows = s.scalars(select(m.FillRow).order_by(m.FillRow.codi))
            return [self._sealed.load(Fill, r) for r in rows]

    def fill(self, codi: int) -> Fill | None:
        with self._sf() as s:
            row = s.get(m.FillRow, codi)
            return self._sealed.load(Fill, row) if row else None

    def finques(self) -> list[Finca]:
        with self._sf() as s:
            rows = s.scalars(select(m.FincaRow).order_by(m.FincaRow.codi))
            return [self._sealed.load(Finca, r) for r in rows]

    def pisos(self) -> list[Pis]:
        with self._sf() as s:
            rows = s.scalars(select(m.PisRow).order_by(m.PisRow.codi))
            return [self._sealed.load(Pis, r) for r in rows]

    def reassign_pis(self, pis_codi: int, fill_codi: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.PisRow, pis_codi)
            if row is None:
                return False
            self._sealed.save(row, fill_codi=fill_codi)
            return True

    def set_proposal(self, pis_codi: int, attr: str, fill_codi: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.PisRow, pis_codi)
            if row is None:
                return False
            self._sealed.save(row, **{attr: fill_codi})
            return True

    def parametres(self, fill_codi: int) -> Parametres | None:
        with self._sf() as s:
            row = s.get(m.ParametresRow, fill_codi)
            return self._sealed.load(Parametres, row) if row else None

    def save_parametres(self, p: Parametres) -> None:
        with self._sf.begin() as s:
            row = s.get(m.ParametresRow, p.fill_codi)
            if row is None:
                row = m.ParametresRow(fill_codi=p.fill_codi)
                s.add(row)
            self._sealed.save(
                row, vol=p.vol, valor_vol=p.valor_vol, llivia=p.llivia, taxacio=p.taxacio
            )

    def set_comentari(self, fill_codi: int, text: str) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.FillRow, fill_codi)
            if row is None:
                return False
            self._sealed.save(row, comentari=text, dia_i_hora=datetime.now())
            return True

    def missatges(self) -> list[Missatge]:
        with self._sf() as s:
            rows = s.scalars(select(m.MissatgeRow).order_by(m.MissatgeRow.id))
            # La data és xifrada: l'ordre cronològic es fa aquí, no a SQL.
            messages = [self._sealed.load(Missatge, r) for r in rows]
            return sorted(messages, key=lambda x: (x.dia_i_hora or datetime.min, x.id or 0))

    def add_missatge(self, autor: str, text: str) -> None:
        with self._sf.begin() as s:
            row = m.MissatgeRow()
            self._sealed.save(row, autor=autor, text=text, dia_i_hora=datetime.now())
            s.add(row)

    def seal_all(self) -> int:
        """Xifra les files encara en clar (migració de dades i importacions). Idempotent."""
        done = 0
        with self._sf.begin() as s:
            for model in _SEALED:
                for row in s.scalars(select(model).where(model.dades.is_(None))):
                    self._sealed.save(row)
                    done += 1
        return done


class SqlSiteRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def list(self) -> list[Site]:
        with self._sf() as s:
            return [_to(Site, r) for r in s.scalars(select(m.SiteRow).order_by(m.SiteRow.name))]

    def get(self, site_id: int) -> Site | None:
        with self._sf() as s:
            row = s.get(m.SiteRow, site_id)
            return _to(Site, row) if row else None

    def save(self, site: Site) -> Site:
        with self._sf.begin() as s:
            row = s.get(m.SiteRow, site.id) if site.id else None
            if row is None:
                row = m.SiteRow()
                s.add(row)
            row.name, row.url, row.status, row.notes = site.name, site.url, site.status, site.notes
            s.flush()
            return _to(Site, row)

    def delete(self, site_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.SiteRow, site_id)
            if row is None:
                return False
            s.delete(row)
            return True


class SqlVerseRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def list(self) -> list[Verse]:
        with self._sf() as s:
            return [_to(Verse, r) for r in s.scalars(select(m.VerseRow).order_by(m.VerseRow.id))]

    def get(self, verse_id: int) -> Verse | None:
        with self._sf() as s:
            row = s.get(m.VerseRow, verse_id)
            return _to(Verse, row) if row else None

    def save(self, verse: Verse) -> Verse:
        with self._sf.begin() as s:
            row = s.get(m.VerseRow, verse.id) if verse.id else None
            if row is None:
                row = m.VerseRow()
                s.add(row)
            row.text = verse.text
            s.flush()
            return _to(Verse, row)

    def settings(self) -> VerseSettings:
        with self._sf() as s:
            row = s.get(m.VerseSettingsRow, 1)
            return _to(VerseSettings, row) if row else VerseSettings()

    def save_settings(self, settings: VerseSettings) -> VerseSettings:
        with self._sf.begin() as s:
            row = s.get(m.VerseSettingsRow, 1)
            if row is None:
                row = m.VerseSettingsRow(id=1)
                s.add(row)
            row.max_length = settings.max_length
            row.font_large = settings.font_large
            row.font_small = settings.font_small
        return settings

    def delete(self, verse_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.VerseRow, verse_id)
            if row is None:
                return False
            s.delete(row)
            return True


class SqlNeedRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def list(self) -> list[CustomNeed]:
        with self._sf() as s:
            return [
                _to(CustomNeed, r)
                for r in s.scalars(select(m.AwsNeedRow).order_by(m.AwsNeedRow.id))
            ]

    def add(self, need: CustomNeed) -> CustomNeed:
        with self._sf.begin() as s:
            row = m.AwsNeedRow(
                name=need.name, tagline=need.tagline, what=need.what, services=need.services
            )
            s.add(row)
            s.flush()
            return _to(CustomNeed, row)

    def delete(self, need_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.AwsNeedRow, need_id)
            if row is None:
                return False
            s.delete(row)
            return True


class SqlMarkRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def for_user(self, user_id: int) -> dict[str, int]:
        with self._sf() as s:
            rows = s.scalars(select(m.AwsMarkRow).where(m.AwsMarkRow.user_id == user_id))
            return {r.key: r.level for r in rows}

    def set(self, user_id: int, key: str, level: int) -> None:
        with self._sf.begin() as s:
            row = s.get(m.AwsMarkRow, (user_id, key))
            if level == 0:
                if row is not None:
                    s.delete(row)
            elif row is None:
                s.add(m.AwsMarkRow(user_id=user_id, key=key, level=level))
            else:
                row.level = level


class SqlSavedRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def for_user(self, user_id: int) -> list[SavedAnswer]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.AwsSavedRow)
                .where(m.AwsSavedRow.user_id == user_id)
                .order_by(m.AwsSavedRow.id.desc())
            )
            return [_to(SavedAnswer, r) for r in rows]

    def add(self, user_id: int, saved: SavedAnswer) -> SavedAnswer:
        with self._sf.begin() as s:
            row = m.AwsSavedRow(user_id=user_id, question=saved.question, answer=saved.answer)
            s.add(row)
            s.flush()
            return _to(SavedAnswer, row)

    def delete(self, user_id: int, saved_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.AwsSavedRow, saved_id)
            if row is None or row.user_id != user_id:
                return False
            s.delete(row)
            return True


class SqlAwsExamMissRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def for_user(self, user_id: int) -> list[ExamMiss]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.AwsExamMissRow)
                .where(m.AwsExamMissRow.user_id == user_id)
                .order_by(m.AwsExamMissRow.id.desc())
            )
            return [_to(ExamMiss, r) for r in rows]

    def add(self, user_id: int, miss: ExamMiss) -> ExamMiss:
        with self._sf.begin() as s:
            row = m.AwsExamMissRow(user_id=user_id, domain=miss.domain, question=miss.question)
            s.add(row)
            s.flush()
            return _to(ExamMiss, row)

    def delete(self, user_id: int, miss_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.AwsExamMissRow, miss_id)
            if row is None or row.user_id != user_id:
                return False
            s.delete(row)
            return True


class SqlTfmMarkRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def for_user(self, user_id: int) -> dict[str, int]:
        with self._sf() as s:
            rows = s.scalars(select(m.TfmMarkRow).where(m.TfmMarkRow.user_id == user_id))
            return {row.key: row.level for row in rows}

    def set(self, user_id: int, key: str, level: int) -> None:
        with self._sf.begin() as s:
            row = s.get(m.TfmMarkRow, (user_id, key))
            if level == 0:
                if row is not None:
                    s.delete(row)
            elif row is None:
                s.add(m.TfmMarkRow(user_id=user_id, key=key, level=level))
            else:
                row.level = level


class SqlTfmSavedRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def for_user(self, user_id: int) -> list[SavedAnswer]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.TfmSavedRow)
                .where(m.TfmSavedRow.user_id == user_id)
                .order_by(m.TfmSavedRow.id.desc())
            )
            return [_to(SavedAnswer, row) for row in rows]

    def add(self, user_id: int, saved: SavedAnswer) -> SavedAnswer:
        with self._sf.begin() as s:
            row = m.TfmSavedRow(user_id=user_id, question=saved.question, answer=saved.answer)
            s.add(row)
            s.flush()
            return _to(SavedAnswer, row)

    def delete(self, user_id: int, saved_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.TfmSavedRow, saved_id)
            if row is None or row.user_id != user_id:
                return False
            s.delete(row)
            return True


class SqlGciMarkRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def for_user(self, user_id: int) -> dict[str, int]:
        with self._sf() as s:
            rows = s.scalars(select(m.GciMarkRow).where(m.GciMarkRow.user_id == user_id))
            return {row.key: row.level for row in rows}

    def set(self, user_id: int, key: str, level: int) -> None:
        with self._sf.begin() as s:
            row = s.get(m.GciMarkRow, (user_id, key))
            if level == 0:
                if row is not None:
                    s.delete(row)
            elif row is None:
                s.add(m.GciMarkRow(user_id=user_id, key=key, level=level))
            else:
                row.level = level


class SqlGciSavedRepository:
    def __init__(self, sf: sessionmaker, row=m.GciSavedRow):
        self._sf = sf
        self._row = row

    def for_user(self, user_id: int) -> list[SavedAnswer]:
        with self._sf() as s:
            rows = s.scalars(
                select(self._row).where(self._row.user_id == user_id).order_by(self._row.id.desc())
            )
            return [_to(SavedAnswer, row) for row in rows]

    def add(self, user_id: int, saved: SavedAnswer) -> SavedAnswer:
        with self._sf.begin() as s:
            row = self._row(user_id=user_id, question=saved.question, answer=saved.answer)
            s.add(row)
            s.flush()
            return _to(SavedAnswer, row)

    def delete(self, user_id: int, saved_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(self._row, saved_id)
            if row is None or row.user_id != user_id:
                return False
            s.delete(row)
            return True


class SqlPhrasalSavedRepository(SqlGciSavedRepository):
    """El calaix d'un apartat d'anglès."""

    def __init__(self, sf: sessionmaker, section: str):
        super().__init__(sf, m.PhrasalSavedRow)
        self._section = section

    def for_user(self, user_id: int) -> list[SavedAnswer]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.PhrasalSavedRow)
                .where(
                    m.PhrasalSavedRow.user_id == user_id,
                    m.PhrasalSavedRow.section == self._section,
                )
                .order_by(m.PhrasalSavedRow.id.desc())
            )
            return [_to(SavedAnswer, row) for row in rows]

    def add(self, user_id: int, saved: SavedAnswer) -> SavedAnswer:
        with self._sf.begin() as s:
            row = m.PhrasalSavedRow(
                user_id=user_id,
                section=self._section,
                question=saved.question,
                answer=saved.answer,
            )
            s.add(row)
            s.flush()
            return _to(SavedAnswer, row)


class SqlPhrasalRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def cards(self, user_id: int) -> dict[str, PhrasalCard]:
        with self._sf() as s:
            rows = s.scalars(select(m.PhrasalCardRow).where(m.PhrasalCardRow.user_id == user_id))
            return {row.key: _to(PhrasalCard, row) for row in rows}

    def put_card(self, user_id: int, card: PhrasalCard) -> PhrasalCard:
        with self._sf.begin() as s:
            s.merge(m.PhrasalCardRow(user_id=user_id, **asdict(card)))
        return card

    def own(self, user_id: int) -> list[dict]:
        row = m.PhrasalVerbRow
        with self._sf() as s:
            query = select(row.data).where(row.user_id == user_id)
            return list(s.scalars(query.order_by(row.created_at.desc())))

    def add_own(self, user_id: int, key: str, data: dict) -> None:
        with self._sf.begin() as s:
            s.merge(m.PhrasalVerbRow(user_id=user_id, key=key, data=data))

    def remove_own(self, user_id: int, key: str) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.PhrasalVerbRow, (user_id, key))
            if row is None:
                return False
            s.delete(row)
            card = s.get(m.PhrasalCardRow, (user_id, key))
            if card is not None:
                s.delete(card)
            return True


class SqlAgentRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def list(self) -> list[Agent]:
        with self._sf() as s:
            return [_to(Agent, r) for r in s.scalars(select(m.AgentRow).order_by(m.AgentRow.name))]

    def get(self, agent_id: int) -> Agent | None:
        with self._sf() as s:
            row = s.get(m.AgentRow, agent_id)
            return _to(Agent, row) if row else None

    def save(self, agent: Agent) -> Agent:
        with self._sf.begin() as s:
            row = s.get(m.AgentRow, agent.id) if agent.id else None
            if row is None:
                row = m.AgentRow()
                s.add(row)
            row.name, row.kind, row.enabled = agent.name, agent.kind, agent.enabled
            row.site_id, row.config = agent.site_id, dict(agent.config)
            s.flush()
            return _to(Agent, row)

    def delete(self, agent_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(m.AgentRow, agent_id)
            if row is None:
                return False
            s.delete(row)
            return True


class SqlAccessRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def get(self, user_id: int) -> Access:
        with self._sf() as s:
            sites = s.scalars(select(m.UserSiteRow.site_id).where(m.UserSiteRow.user_id == user_id))
            agents = s.execute(
                select(m.UserAgentRow.agent_id, m.UserAgentRow.can_work).where(
                    m.UserAgentRow.user_id == user_id
                )
            ).all()
            contents = s.scalars(
                select(m.UserContentRow.content_id).where(m.UserContentRow.user_id == user_id)
            )
            return Access(
                frozenset(sites),
                frozenset(a for a, _ in agents),
                frozenset(a for a, work in agents if work),
                frozenset(contents),
            )

    def set(self, user_id: int, access: Access) -> None:
        with self._sf.begin() as s:
            for row in (m.UserSiteRow, m.UserAgentRow, m.UserContentRow):
                s.execute(delete(row).where(row.user_id == user_id))
            s.add_all(m.UserSiteRow(user_id=user_id, site_id=i) for i in access.site_ids)
            s.add_all(
                m.UserAgentRow(user_id=user_id, agent_id=i, can_work=i in access.work_agent_ids)
                for i in access.agent_ids
            )
            s.add_all(m.UserContentRow(user_id=user_id, content_id=i) for i in access.content_ids)


class SqlCyranoRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    @staticmethod
    def _line(r: m.CyranoLineRow) -> Line:
        return Line(
            r.id, r.act, r.scene, r.position, r.kind, r.speaker, r.stamp, r.text, bool(r.reviewed)
        )

    def sections(self) -> list[tuple[int, int]]:
        with self._sf() as s:
            rows = s.execute(
                select(m.CyranoLineRow.act, m.CyranoLineRow.scene)
                .distinct()
                .order_by(m.CyranoLineRow.act, m.CyranoLineRow.scene)
            )
            return [(a, sc) for a, sc in rows]

    def all_lines(self) -> list[Line]:
        with self._sf() as s:
            rows = s.scalars(select(m.CyranoLineRow).order_by(m.CyranoLineRow.position))
            return [self._line(r) for r in rows]

    def titles(self) -> list[Line]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.CyranoLineRow)
                .where(m.CyranoLineRow.kind == "title", m.CyranoLineRow.scene == 0)
                .order_by(m.CyranoLineRow.position)
            )
            return [self._line(r) for r in rows]

    def scene(self, act: int, scene: int) -> list[Line]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.CyranoLineRow)
                .where(m.CyranoLineRow.act == act, m.CyranoLineRow.scene == scene)
                .order_by(m.CyranoLineRow.position)
            )
            return [self._line(r) for r in rows]

    def speakers(self) -> list[tuple[str, int]]:
        with self._sf() as s:
            rows = s.execute(
                select(m.CyranoLineRow.speaker, func.count())
                .where(m.CyranoLineRow.speaker.is_not(None))
                .group_by(m.CyranoLineRow.speaker)
            )
            return [(name, n) for name, n in rows]

    def search(self, terms: list[str], speaker: str | None, limit: int) -> list[Line]:
        query = select(m.CyranoLineRow).where(m.CyranoLineRow.act > 0)
        for term in terms:
            query = query.where(m.CyranoLineRow.norm.contains(term, autoescape=True))
        if speaker:
            query = query.where(m.CyranoLineRow.speaker.istartswith(speaker, autoescape=True))
        with self._sf() as s:
            rows = s.scalars(query.order_by(m.CyranoLineRow.position).limit(limit))
            return [self._line(r) for r in rows]

    def update(
        self,
        line_id: int,
        speaker: str | None,
        kind: str,
        text: str,
        norm: str,
        stamp: str | None,
        by: str,
    ) -> Line | None:
        with self._sf.begin() as s:
            row = s.get(m.CyranoLineRow, line_id)
            if row is None:
                return None
            if not s.scalar(
                select(func.count())
                .select_from(m.CyranoRevisionRow)
                .where(m.CyranoRevisionRow.line_id == line_id)
            ):  # primera edició: es conserva el text original
                s.add(
                    m.CyranoRevisionRow(
                        line_id=line_id,
                        speaker=row.speaker,
                        kind=row.kind,
                        text=row.text,
                        stamp=row.stamp,
                    )
                )
            now = _now()
            if (row.speaker, row.kind, row.text, row.stamp) != (speaker, kind, text, stamp):
                row.reviewed = False  # si canvia res, cal tornar-la a revisar
            row.speaker, row.kind, row.text, row.norm, row.stamp, row.updated_at = (
                speaker,
                kind,
                text,
                norm,
                stamp,
                now,
            )
            s.add(
                m.CyranoRevisionRow(
                    line_id=line_id,
                    speaker=speaker,
                    kind=kind,
                    text=text,
                    stamp=stamp,
                    edited_by=by,
                    edited_at=now,
                )
            )
            s.flush()
            return self._line(row)

    def set_reviewed(self, line_id: int, reviewed: bool) -> Line | None:
        with self._sf.begin() as s:
            row = s.get(m.CyranoLineRow, line_id)
            if row is None:
                return None
            row.reviewed = reviewed
            s.flush()
            return self._line(row)

    def insert_after(
        self,
        line_id: int,
        speaker: str | None,
        kind: str,
        text: str,
        norm: str,
        stamp: str | None,
        by: str,
    ) -> Line | None:
        """Línia nova just a sota de `line_id`, a la mateixa escena; la resta es desplacen."""
        with self._sf.begin() as s:
            anchor = s.get(m.CyranoLineRow, line_id)
            if anchor is None:
                return None
            s.execute(
                update(m.CyranoLineRow)
                .where(m.CyranoLineRow.position > anchor.position)
                .values(position=m.CyranoLineRow.position + 1)
            )
            now = _now()
            row = m.CyranoLineRow(
                act=anchor.act,
                scene=anchor.scene,
                position=anchor.position + 1,
                kind=kind,
                speaker=speaker,
                stamp=stamp,
                text=text,
                norm=norm,
                updated_at=now,
            )
            s.add(row)
            s.flush()
            s.add(
                m.CyranoRevisionRow(
                    line_id=row.id,
                    speaker=speaker,
                    kind=kind,
                    text=text,
                    stamp=stamp,
                    edited_by=by,
                    edited_at=now,
                )
            )
            return self._line(row)

    @staticmethod
    def _revision(r: m.CyranoRevisionRow) -> Revision:
        return Revision(
            r.id, r.line_id, r.speaker, r.kind, r.text, r.stamp, r.edited_by, r.edited_at
        )

    def history(self, line_id: int) -> list[Revision]:
        with self._sf() as s:
            rows = s.scalars(
                select(m.CyranoRevisionRow)
                .where(m.CyranoRevisionRow.line_id == line_id)
                .order_by(m.CyranoRevisionRow.id.desc())
            )
            return [self._revision(r) for r in rows]

    def delete(self, line_id: int, kinds: tuple[str, ...]) -> Line | None:
        """Treu la línia (si és d'un dels tipus) i el seu historial; tanca el forat de posicions."""
        with self._sf.begin() as s:
            row = s.get(m.CyranoLineRow, line_id)
            if row is None or row.kind not in kinds:
                return None
            gone = self._line(row)
            s.execute(delete(m.CyranoRevisionRow).where(m.CyranoRevisionRow.line_id == line_id))
            s.delete(row)
            s.flush()
            s.execute(
                update(m.CyranoLineRow)
                .where(m.CyranoLineRow.position > row.position)
                .values(position=m.CyranoLineRow.position - 1)
            )
            return gone

    def revision(self, revision_id: int) -> Revision | None:
        with self._sf() as s:
            row = s.get(m.CyranoRevisionRow, revision_id)
            return self._revision(row) if row else None

    def unreviewed_count(self) -> int:
        """Línies (menys els títols) que encara no tenen el xec verd de revisada."""
        with self._sf() as s:
            return (
                s.scalar(
                    select(func.count())
                    .select_from(m.CyranoLineRow)
                    .where(m.CyranoLineRow.kind != "title", m.CyranoLineRow.reviewed.is_(False))
                )
                or 0
            )

    def edited_count(self) -> int:
        with self._sf() as s:
            return (
                s.scalar(
                    select(func.count())
                    .select_from(m.CyranoLineRow)
                    .where(m.CyranoLineRow.updated_at.is_not(None))
                )
                or 0
            )

    def replace_all(self, lines: list[Line], norms: list[str]) -> int:
        with self._sf.begin() as s:
            s.execute(delete(m.CyranoRevisionRow))
            s.execute(delete(m.CyranoLineRow))
            s.add_all(
                m.CyranoLineRow(
                    act=ln.act,
                    scene=ln.scene,
                    position=ln.position,
                    kind=ln.kind,
                    speaker=ln.speaker,
                    stamp=ln.stamp,
                    text=ln.text,
                    norm=norm,
                )
                for ln, norm in zip(lines, norms, strict=True)
            )
        return len(lines)


class SqlGciHighlightRepository:
    """Subratllats d'una secció d'estudi (per defecte, la del GSI)."""

    def __init__(self, sf: sessionmaker, row=m.GciHighlightRow):
        self._sf = sf
        self._row = row

    def for_user(self, user_id: int) -> list[Highlight]:
        with self._sf() as s:
            rows = s.scalars(
                select(self._row).where(self._row.user_id == user_id).order_by(self._row.id)
            )
            return [_to(Highlight, row) for row in rows]

    def add(self, user_id: int, highlight: Highlight) -> Highlight:
        with self._sf.begin() as s:
            row = self._row(
                user_id=user_id, topic=highlight.topic, part=highlight.part, text=highlight.text
            )
            s.add(row)
            s.flush()
            return _to(Highlight, row)

    def delete(self, user_id: int, highlight_id: int) -> bool:
        with self._sf.begin() as s:
            row = s.get(self._row, highlight_id)
            if row is None or row.user_id != user_id:
                return False
            s.delete(row)
            return True


class SqlAwsHighlightRepository(SqlGciHighlightRepository):
    def __init__(self, sf: sessionmaker):
        super().__init__(sf, m.AwsHighlightRow)


class SqlHighlightRepository(SqlGciHighlightRepository):
    def __init__(self, sf: sessionmaker):
        super().__init__(sf, m.HighlightRow)


class SqlGlossaryRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    @staticmethod
    def _query(user_id: int, section: str):
        row = m.GlossaryTermRow
        return select(row).where(row.user_id == user_id, row.section == section)

    def for_user(self, user_id: int, section: str) -> dict[str, GlossaryTerm]:
        with self._sf() as s:
            return {
                row.key: GlossaryTerm(row.term, row.meaning, hidden=row.hidden)
                for row in s.scalars(self._query(user_id, section))
            }

    def put(self, user_id: int, section: str, key: str, term: GlossaryTerm) -> GlossaryTerm:
        with self._sf.begin() as s:
            row = s.scalar(self._query(user_id, section).where(m.GlossaryTermRow.key == key))
            if row is None:
                row = m.GlossaryTermRow(user_id=user_id, section=section, key=key)
                s.add(row)
            row.term, row.meaning, row.hidden = term.term, term.meaning, term.hidden
        return term

    def delete(self, user_id: int, section: str, key: str) -> None:
        with self._sf.begin() as s:
            row = s.scalar(self._query(user_id, section).where(m.GlossaryTermRow.key == key))
            if row is not None:
                s.delete(row)


class SqlTutorModelRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def get(self) -> str | None:
        with self._sf() as s:
            row = s.get(m.StudySettingsRow, 1)
            return row.tutor_model if row else None

    def set(self, key: str) -> None:
        with self._sf.begin() as s:
            s.merge(m.StudySettingsRow(id=1, tutor_model=key))


class SqlCostRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def load(self) -> AccountCosts | None:
        with self._sf() as s:
            row = s.get(m.AwsCostsRow, 1)
            if row is None or row.data.get("rules") != RULES:
                return None
            data, at = row.data, row.fetched_at
        return AccountCosts(
            tuple(CostLine(date.fromisoformat(day), *rest) for day, *rest in data["lines"]),
            tuple(Charge(date.fromisoformat(day), *rest) for day, *rest in data["charges"]),
            at if at.tzinfo else at.replace(tzinfo=UTC),  # SQLite no desa la zona horària
        )

    def save(self, costs: AccountCosts) -> None:
        data = {
            name: [[x.month.isoformat(), *list(asdict(x).values())[1:]] for x in rows]
            for name, rows in (("lines", costs.lines), ("charges", costs.charges))
        }
        with self._sf.begin() as s:
            data = {**data, "rules": RULES}
            s.merge(m.AwsCostsRow(id=1, data=data, fetched_at=costs.fetched_at))


class SqlSpendingRepository:
    def __init__(self, sf: sessionmaker):
        self._sf = sf

    def add(self, day: date, item: str, dollars: float, questions: int = 0) -> None:
        row = m.StudyCostRow
        more = (
            update(row)
            .where(row.day == day, row.item == item)
            .values(dollars=row.dollars + dollars, questions=row.questions + questions)
        )
        with self._sf.begin() as s:
            if s.execute(more).rowcount:
                return
        try:
            with self._sf.begin() as s:
                s.add(row(day=day, item=item, dollars=dollars, questions=questions))
        except IntegrityError:  # una altra resposta l'acaba de crear
            with self._sf.begin() as s:
                s.execute(more)

    def add_once(self, day: date, item: str, dollars: float) -> None:
        try:
            with self._sf.begin() as s:
                s.add(m.StudyCostRow(day=day, item=item, dollars=dollars))
        except IntegrityError:
            pass

    def total(self, since: date, until: date) -> float:
        with self._sf() as s:
            query = select(func.sum(m.StudyCostRow.dollars)).where(
                m.StudyCostRow.day.between(since, until)
            )
            return s.scalar(query) or 0.0

    def first_day(self) -> date | None:
        with self._sf() as s:
            return s.scalar(select(func.min(m.StudyCostRow.day)))

    def by_item(self, since: date, until: date) -> dict[str, float]:
        row = m.StudyCostRow
        query = (
            select(row.item, func.sum(row.dollars))
            .where(row.day.between(since, until))
            .group_by(row.item)
        )
        with self._sf() as s:
            return {item: dollars for item, dollars in s.execute(query)}

    def shown(self) -> bool:
        with self._sf() as s:
            row = s.get(m.StudySettingsRow, 1)
            return bool(row and row.show_spending)

    def set_shown(self, shown: bool) -> None:
        with self._sf.begin() as s:
            row = s.get(m.StudySettingsRow, 1)
            if row is None:  # sense model triat: segueix valent el de per defecte
                row = m.StudySettingsRow(id=1, tutor_model="")
                s.add(row)
            row.show_spending = shown

    def questions(self, since: date) -> list[tuple[str, float, int]]:
        row = m.StudyCostRow
        asked = func.sum(row.questions)
        query = (
            select(row.item, func.sum(row.dollars), asked)
            .where(row.day >= since)
            .group_by(row.item)
            .having(asked > 0)
            .order_by(func.max(row.day).desc(), asked.desc())
        )
        with self._sf() as s:
            return [tuple(r) for r in s.execute(query)]

    def first_question_day(self) -> date | None:
        with self._sf() as s:
            return s.scalar(
                select(func.min(m.StudyCostRow.day)).where(m.StudyCostRow.questions > 0)
            )

    def has(self, item: str) -> bool:
        with self._sf() as s:
            return bool(
                s.scalar(
                    select(func.count())
                    .select_from(m.StudyCostRow)
                    .where(m.StudyCostRow.item == item)
                )
            )


class SqlMemoryRepository:
    """Versions de la memòria del TFM (vegeu MemoryRepository)."""

    def __init__(self, sf: sessionmaker):
        self._sf = sf

    @staticmethod
    def _utc(when: datetime | None) -> datetime | None:
        return when.replace(tzinfo=UTC) if when and when.tzinfo is None else when  # SQLite

    def _version(self, row: m.TfmMemoryRow, data: dict | None = None) -> MemoryVersion:
        return MemoryVersion(
            row.id,
            row.filename,
            self._utc(row.saved_at),
            self._utc(row.created_at),
            self._utc(row.activated_at),
            data or {},
        )

    def add(self, version: MemoryVersion) -> MemoryVersion:
        with self._sf.begin() as s:
            row = m.TfmMemoryRow(
                filename=version.filename, saved_at=version.saved_at, data=version.data
            )
            s.add(row)
            s.flush()
            return self._version(row, version.data)

    def get(self, version_id: int) -> MemoryVersion | None:
        with self._sf() as s:
            row = s.get(m.TfmMemoryRow, version_id)
            return self._version(row, row.data) if row else None

    def list(self) -> list[MemoryVersion]:
        query = (
            select(m.TfmMemoryRow)
            .options(defer(m.TfmMemoryRow.data))
            .order_by(m.TfmMemoryRow.id.desc())
        )
        with self._sf() as s:
            return [self._version(row) for row in s.scalars(query)]

    def latest(self) -> tuple[int, datetime] | None:
        row = m.TfmMemoryRow
        query = (
            select(row.id, row.activated_at)
            .where(row.activated_at.is_not(None))
            .order_by(row.activated_at.desc(), row.id.desc())
            .limit(1)
        )
        with self._sf() as s:
            found = s.execute(query).first()
            return (found[0], self._utc(found[1])) if found else None

    def activate(self, version_id: int | None) -> None:
        row = m.TfmMemoryRow
        with self._sf.begin() as s:
            s.execute(update(row).values(activated_at=None))
            if version_id is not None:
                now = datetime.now(UTC)
                s.execute(update(row).where(row.id == version_id).values(activated_at=now))

    def delete(self, version_id: int) -> None:
        with self._sf.begin() as s:  # SQLite no aplica ON DELETE CASCADE
            for row in (m.TfmMemoryFigureRow, m.TfmMemoryDerivedRow):
                s.execute(delete(row).where(row.memory_id == version_id))
            s.execute(delete(m.TfmMemoryRow).where(m.TfmMemoryRow.id == version_id))

    def put_figure(self, version_id: int, file: str, png: bytes) -> None:
        with self._sf.begin() as s:
            s.merge(m.TfmMemoryFigureRow(memory_id=version_id, file=file, png=png))

    def figure(self, version_id: int, file: str) -> bytes | None:
        with self._sf() as s:
            row = s.get(m.TfmMemoryFigureRow, (version_id, file))
            return row.png if row else None

    def figure_files(self, version_id: int) -> set[str]:
        row = m.TfmMemoryFigureRow
        with self._sf() as s:
            return set(s.scalars(select(row.file).where(row.memory_id == version_id)))

    def derived(self, version_id: int) -> list[DerivedPart]:
        row = m.TfmMemoryDerivedRow
        with self._sf() as s:
            return [
                DerivedPart(r.part, r.items, r.reviewed, r.changes)
                for r in s.scalars(select(row).where(row.memory_id == version_id))
            ]

    def put_derived(self, version_id: int, part: DerivedPart) -> None:
        with self._sf.begin() as s:
            s.merge(
                m.TfmMemoryDerivedRow(
                    memory_id=version_id,
                    part=part.part,
                    items=part.items,
                    changes=part.changes,
                    reviewed=part.reviewed,
                )
            )


class SqlStudyDocumentRepository:
    """Documents de cada app d'estudi (vegeu StudyDocumentRepository)."""

    def __init__(self, sf: sessionmaker):
        self._sf = sf

    @staticmethod
    def _document(row: m.StudyDocumentRow, sections: list | None = None) -> StudyDocument:
        return StudyDocument(
            row.id, row.area, row.filename, row.enabled, row.chars, row.created_at, sections or []
        )

    def list(self, area: str) -> list[StudyDocument]:
        row = m.StudyDocumentRow
        query = select(row).options(defer(row.sections)).where(row.area == area).order_by(row.id)
        with self._sf() as s:
            return [self._document(r) for r in s.scalars(query)]

    def add(self, document: StudyDocument) -> StudyDocument:
        with self._sf.begin() as s:
            row = m.StudyDocumentRow(
                area=document.area,
                filename=document.filename,
                enabled=document.enabled,
                chars=document.chars,
                sections=document.sections,
            )
            s.add(row)
            s.flush()
            return self._document(row)

    def set_enabled(self, document_id: int, enabled: bool) -> bool:
        row = m.StudyDocumentRow
        with self._sf.begin() as s:
            done = s.execute(update(row).where(row.id == document_id).values(enabled=enabled))
            return done.rowcount > 0

    def delete(self, document_id: int) -> bool:
        row = m.StudyDocumentRow
        with self._sf.begin() as s:
            return s.execute(delete(row).where(row.id == document_id)).rowcount > 0

    def active_ids(self, area: str) -> list[int]:
        row = m.StudyDocumentRow
        query = select(row.id).where(row.area == area, row.enabled).order_by(row.id)
        with self._sf() as s:
            return list(s.scalars(query))

    def load(self, ids: tuple[int, ...]) -> list[StudyDocument]:
        if not ids:
            return []
        row = m.StudyDocumentRow
        with self._sf() as s:
            found = s.scalars(select(row).where(row.id.in_(ids)).order_by(row.id))
            return [self._document(r, r.sections) for r in found]

    def sources_off(self, area: str) -> set[str]:
        row = m.StudySourceOffRow
        with self._sf() as s:
            return set(s.scalars(select(row.key).where(row.area == area)))

    def set_source(self, area: str, key: str, enabled: bool) -> None:
        row = m.StudySourceOffRow
        with self._sf.begin() as s:
            s.execute(delete(row).where(row.area == area, row.key == key))
            if not enabled:
                s.add(row(area=area, key=key))
