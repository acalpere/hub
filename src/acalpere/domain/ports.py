"""Ports: les interfícies que el domini i l'aplicació necessiten del món exterior."""

from __future__ import annotations

from collections.abc import Callable, Iterator, Sequence
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path
from typing import Protocol

from .aws import CustomNeed, SavedAnswer
from .calendar import Assignacio, Germa, HistoryEntry, LastModification, Modalitat
from .costs import AccountCosts
from .cyrano import Line, Revision
from .glossary import GlossaryTerm
from .hub import Access, Agent, Site
from .identity import Content, Passkey, PasskeyCredential, Profile, User
from .inheritance import Fill, Finca, Missatge, Parametres, Pis
from .phrasal import PhrasalCard
from .study import StudyDocument
from .tfm import DerivedPart, MemoryVersion
from .verses import Verse, VerseSettings


class PasswordHasher(Protocol):
    def hash(self, password: str) -> str: ...

    def verify(self, password: str, stored: str) -> bool: ...


class UserRepository(Protocol):
    def get(self, user_id: int) -> User | None: ...

    def by_username(self, username: str) -> User | None: ...

    def list(self) -> list[User]: ...

    def add(
        self, username: str, password_hash: str, role: str, profile: Profile | None = None
    ) -> User: ...

    def update(self, user_id: int, username: str, role: str, profile: Profile) -> None: ...

    def set_password(self, user_id: int, password_hash: str) -> None: ...

    def set_role(self, user_id: int, role: str) -> None: ...

    def set_totp_secret(self, user_id: int, secret: str | None) -> None: ...


class TotpAuthenticator(Protocol):
    def new_secret(self) -> str: ...

    def verify(self, secret: str, code: str) -> bool: ...

    def uri(self, secret: str, username: str) -> str: ...


class PasskeyRepository(Protocol):
    def for_user(self, user_id: int) -> list[Passkey]: ...

    def by_credential_id(self, credential_id: str) -> Passkey | None: ...

    def add(self, passkey: Passkey) -> Passkey: ...

    def set_sign_count(self, passkey_id: int, sign_count: int) -> None: ...

    def delete(self, user_id: int, passkey_id: int) -> bool: ...


class PasskeyVerifier(Protocol):
    """WebAuthn: genera les opcions i verifica les respostes del navegador."""

    def registration_options(
        self, rp_id: str, user_id: int, username: str, existing: list[str]
    ) -> tuple[dict, bytes]: ...

    def verify_registration(
        self, response: dict, challenge: bytes, rp_id: str, origin: str
    ) -> PasskeyCredential: ...

    def authentication_options(self, rp_id: str) -> tuple[dict, bytes]: ...

    def credential_id(self, response: dict) -> str: ...

    def verify_authentication(
        self, response: dict, challenge: bytes, rp_id: str, origin: str, passkey: Passkey
    ) -> int: ...


class ContentRepository(Protocol):
    def list(self) -> list[Content]: ...


class CalendarRepository(Protocol):
    def germans(self) -> list[Germa]: ...

    def modalitats(self) -> list[Modalitat]: ...

    def assignacions(self) -> list[Assignacio]: ...

    def assignacions_on(self, day: date) -> list[Assignacio]: ...

    def add(self, assignacio: Assignacio, entry: HistoryEntry) -> Assignacio:
        """Desa l'assignació, l'historial i la data de darrera modificació en una transacció."""
        ...

    def remove(self, items: list[Assignacio], by: int | None, details: str) -> int:
        """Elimina les assignacions i anota l'historial en una transacció."""
        ...

    def last_modification(self) -> LastModification | None: ...

    def history(self, limit: int) -> list[HistoryEntry]: ...


class Cipher(Protocol):
    """Xifratge de dades en repòs: el que arriba a la base de dades és il·legible sense la clau."""

    def encrypt(self, plaintext: str, context: str) -> str: ...

    def decrypt(self, token: str, context: str) -> str: ...


class InheritanceRepository(Protocol):
    def fills(self) -> list[Fill]: ...

    def fill(self, codi: int) -> Fill | None: ...

    def finques(self) -> list[Finca]: ...

    def pisos(self) -> list[Pis]: ...

    def reassign_pis(self, pis_codi: int, fill_codi: int) -> bool: ...

    def set_proposal(self, pis_codi: int, attr: str, fill_codi: int) -> bool: ...

    def parametres(self, fill_codi: int) -> Parametres | None: ...

    def save_parametres(self, p: Parametres) -> None: ...

    def set_comentari(self, fill_codi: int, text: str) -> bool: ...

    def missatges(self) -> list[Missatge]: ...

    def seal_all(self) -> int: ...

    def add_missatge(self, autor: str, text: str) -> None: ...


class SiteRepository(Protocol):
    def list(self) -> list[Site]: ...

    def get(self, site_id: int) -> Site | None: ...

    def save(self, site: Site) -> Site: ...

    def delete(self, site_id: int) -> bool: ...


class AgentRepository(Protocol):
    def list(self) -> list[Agent]: ...

    def get(self, agent_id: int) -> Agent | None: ...

    def save(self, agent: Agent) -> Agent: ...

    def delete(self, agent_id: int) -> bool: ...


class AccessRepository(Protocol):
    def get(self, user_id: int) -> Access: ...

    def set(self, user_id: int, access: Access) -> None: ...


class CyranoRepository(Protocol):
    def sections(self) -> list[tuple[int, int]]: ...

    def all_lines(self) -> list[Line]: ...

    def titles(self) -> list[Line]: ...

    def scene(self, act: int, scene: int) -> list[Line]: ...

    def speakers(self) -> list[tuple[str, int]]: ...

    def search(self, terms: list[str], speaker: str | None, limit: int) -> list[Line]: ...

    def update(
        self,
        line_id: int,
        speaker: str | None,
        kind: str,
        text: str,
        norm: str,
        stamp: str | None,
        by: str,
    ) -> Line | None: ...

    def insert_after(
        self,
        line_id: int,
        speaker: str | None,
        kind: str,
        text: str,
        norm: str,
        stamp: str | None,
        by: str,
    ) -> Line | None: ...

    def set_reviewed(self, line_id: int, reviewed: bool) -> Line | None: ...

    def unreviewed_count(self) -> int: ...

    def delete(self, line_id: int, kinds: tuple[str, ...]) -> Line | None: ...

    def history(self, line_id: int) -> list[Revision]: ...

    def revision(self, revision_id: int) -> Revision | None: ...

    def edited_count(self) -> int: ...

    def replace_all(self, lines: list[Line], norms: list[str]) -> int: ...


class PlayRenderer(Protocol):
    def render(self, lines: list[Line], title: str) -> bytes: ...


class MediaStore(Protocol):
    def video_url(self, name: str) -> str | None:
        """Adreça (temporal) per reproduir el vídeo, o None si encara no s'ha pujat."""
        ...

    def local_file(self, name: str) -> Path | None:
        """El fitxer, quan viu al disc (només en local); a AWS no."""
        ...


@dataclass(frozen=True)
class Library:
    """Documents que el model pot obrir pel seu compte mentre prepara la resposta."""

    description: str  # què hi ha i quan val la pena obrir-ho
    read: Callable[[Sequence[str]], str]  # el text dels apartats que demana


class TutorModelRepository(Protocol):
    def get(self) -> str | None:
        """La clau del model triat, o None si no se n'ha triat cap."""
        ...

    def set(self, key: str) -> None: ...


class SpendingRepository(Protocol):
    """Dòlars gastats per dia i concepte (un model, la veu…)."""

    def add(self, day: date, item: str, dollars: float, questions: int = 0) -> None:
        """Suma al que ja hi havia aquell dia."""
        ...

    def add_once(self, day: date, item: str, dollars: float) -> None:
        """Ho apunta només si encara no hi és."""
        ...

    def total(self, since: date, until: date) -> float: ...

    def first_day(self) -> date | None: ...

    def has(self, item: str) -> bool: ...

    def by_item(self, since: date, until: date) -> dict[str, float]: ...

    def shown(self) -> bool:
        """Si els assistents ensenyen la despesa."""
        ...

    def set_shown(self, shown: bool) -> None: ...

    def questions(self, since: date) -> list[tuple[str, float, int]]:
        """Concepte, dòlars i consultes; primer el que s'ha fet servir més recentment."""
        ...

    def first_question_day(self) -> date | None: ...


class CostSource(Protocol):
    def fetch(self, since: date, now: datetime) -> AccountCosts:
        """Tot el que ha cobrat AWS des d'un dia, per mes i projecte."""
        ...


class CostRepository(Protocol):
    def load(self) -> AccountCosts | None: ...

    def save(self, costs: AccountCosts) -> None:
        """Substitueix la lectura anterior."""
        ...


class Tutor(Protocol):
    def answer(
        self,
        service: str,
        concept: str,
        question: str,
        history: list[tuple[str, str]],
        max_tokens: int = 3000,
        images: list[bytes] | None = None,  # PNG que el model ha de «veure» amb la pregunta
        library: Library | None = None,
        about: str = "",  # de què va, si `question` són instruccions (vegeu DocumentedTutor)
        chat: bool = False,  # una consulta del xat: compta per al preu per consulta
    ) -> str: ...

    def stream(
        self,
        service: str,
        concept: str,
        question: str,
        history: list[tuple[str, str]],
        max_tokens: int = 6000,
        images: list[bytes] | None = None,
        library: Library | None = None,
    ) -> Iterator[str]:
        """La mateixa resposta, a trossos i a mesura que el model l'escriu."""
        ...

    def warm(self) -> None:
        """Deixa el client a punt perquè la primera pregunta no hagi d'esperar."""
        ...


class Speaker(Protocol):
    def synthesize(self, text: str, language: str = "ca-ES") -> bytes:
        """Àudio (MP3) del text llegit en veu alta, en català central si no es diu res més."""
        ...


class Transcriber(Protocol):
    def stream_url(self, language: str, sample_rate: int) -> str:
        """Enllaç signat (wss://, caduca aviat) per enviar-hi la veu i rebre'n el text."""
        ...


class VerseRepository(Protocol):
    def list(self) -> list[Verse]: ...

    def get(self, verse_id: int) -> Verse | None: ...

    def save(self, verse: Verse) -> Verse: ...

    def delete(self, verse_id: int) -> bool: ...

    def settings(self) -> VerseSettings: ...

    def save_settings(self, settings: VerseSettings) -> VerseSettings: ...


class NeedRepository(Protocol):
    def list(self) -> list[CustomNeed]: ...

    def add(self, need: CustomNeed) -> CustomNeed: ...

    def delete(self, need_id: int) -> bool: ...


class MarkRepository(Protocol):
    def for_user(self, user_id: int) -> dict[str, int]: ...

    def set(self, user_id: int, key: str, level: int) -> None:
        """Nivell 0: treu la marca."""


class SavedRepository(Protocol):
    def for_user(self, user_id: int) -> list[SavedAnswer]: ...

    def add(self, user_id: int, saved: SavedAnswer) -> SavedAnswer: ...

    def delete(self, user_id: int, saved_id: int) -> bool: ...


class ExamMissRepository(Protocol):
    def for_user(self, user_id: int) -> list: ...

    def add(self, user_id: int, miss) -> object: ...

    def delete(self, user_id: int, miss_id: int) -> bool: ...


class HighlightRepository(Protocol):
    def for_user(self, user_id: int) -> list: ...

    def add(self, user_id: int, highlight) -> object: ...

    def delete(self, user_id: int, highlight_id: int) -> bool: ...


class PhrasalRepository(Protocol):
    def cards(self, user_id: int) -> dict[str, PhrasalCard]: ...

    def put_card(self, user_id: int, card: PhrasalCard) -> PhrasalCard: ...

    def own(self, user_id: int) -> list[dict]:
        """Els verbs que ha afegit l'usuari, l'últim primer."""
        ...

    def add_own(self, user_id: int, key: str, data: dict) -> None: ...

    def remove_own(self, user_id: int, key: str) -> bool:
        """Treu el verb i el seu progrés."""
        ...


class GlossaryRepository(Protocol):
    """Termes propis de cada usuari per secció, indexats per la clau del terme (`term_key`)."""

    def for_user(self, user_id: int, section: str) -> dict[str, GlossaryTerm]: ...

    def put(self, user_id: int, section: str, key: str, term: GlossaryTerm) -> GlossaryTerm: ...

    def delete(self, user_id: int, section: str, key: str) -> None: ...


class Reviewer(Protocol):
    """Repassa contingut d'estudi amb un document sencer al davant."""

    def review(self, document: str, prompt: str, max_tokens: int = 4000) -> str: ...


class MemoryRepository(Protocol):
    """Versions de la memòria del TFM, amb les figures i el contingut que se n'ha derivat."""

    def add(self, version: MemoryVersion) -> MemoryVersion: ...

    def get(self, version_id: int) -> MemoryVersion | None: ...

    def list(self) -> list[MemoryVersion]:
        """Totes, sense `data`, de la més nova a la més antiga."""

    def latest(self) -> tuple[int, datetime] | None:
        """Id i moment d'activació de la versió activa, si n'hi ha (consulta lleugera)."""

    def activate(self, version_id: int | None) -> None:
        """Activa una versió; amb None, les desactiva totes."""

    def delete(self, version_id: int) -> None: ...

    def put_figure(self, version_id: int, file: str, png: bytes) -> None: ...

    def figure(self, version_id: int, file: str) -> bytes | None: ...

    def figure_files(self, version_id: int) -> set[str]: ...

    def derived(self, version_id: int) -> list[DerivedPart]: ...

    def put_derived(self, version_id: int, part: DerivedPart) -> None: ...


class StudyDocumentRepository(Protocol):
    """Documents afegits a cada app d'estudi i fonts de sèrie que s'hi han apagat."""

    def list(self, area: str) -> list[StudyDocument]:
        """Tots, sense `sections`, per ordre d'arribada."""

    def add(self, document: StudyDocument) -> StudyDocument: ...

    def set_enabled(self, document_id: int, enabled: bool) -> bool: ...

    def delete(self, document_id: int) -> bool: ...

    def active_ids(self, area: str) -> list[int]: ...

    def load(self, ids: tuple[int, ...]) -> list[StudyDocument]:
        """Els documents sencers, en aquest ordre."""

    def sources_off(self, area: str) -> set[str]: ...

    def set_source(self, area: str, key: str, enabled: bool) -> None: ...
