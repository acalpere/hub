"""Arrel de composició: l'únic lloc on els ports es connecten amb els adaptadors."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from sqlalchemy.orm import sessionmaker

from .adapters.crypto import AesGcmCipher, PlainCipher
from .adapters.media import LocalMediaStore, S3MediaStore
from .adapters.passkeys import WebAuthnVerifier
from .adapters.pdf import PdfPlayRenderer
from .adapters.persistence.engine import make_session_factory
from .adapters.persistence.repos import (
    SqlAccessRepository,
    SqlAgentRepository,
    SqlAwsExamMissRepository,
    SqlAwsHighlightRepository,
    SqlCalendarRepository,
    SqlContentRepository,
    SqlCyranoRepository,
    SqlGciHighlightRepository,
    SqlGciMarkRepository,
    SqlGciSavedRepository,
    SqlGlossaryRepository,
    SqlHighlightRepository,
    SqlInheritanceRepository,
    SqlMarkRepository,
    SqlNeedRepository,
    SqlPasskeyRepository,
    SqlSavedRepository,
    SqlSiteRepository,
    SqlTfmMarkRepository,
    SqlTfmSavedRepository,
    SqlTutorModelRepository,
    SqlUserRepository,
    SqlVerseRepository,
)
from .adapters.speech import PollySpeaker
from .adapters.transcribe import TranscribeStreaming
from .adapters.tutor import AnthropicTutor, BedrockTutor
from .application.auth import AuthService
from .application.aws_notes import AwsNotesService
from .application.calendar import CalendarService
from .application.cyrano import CyranoService
from .application.gci_notes import GciNotesService
from .application.gci_tutor import GciKnowledge, GciTutorService
from .application.glossary import GlossaryService
from .application.highlights import HighlightService
from .application.hub import HubService
from .application.inheritance import InheritanceService
from .application.menu import MenuService
from .application.mfa import MfaService
from .application.speech import SpeechService
from .application.tfm_notes import TfmNotesService
from .application.tfm_tutor import TfmKnowledge, TfmTutorService
from .application.tutor import TutorService
from .application.tutor_models import TutorModelService
from .application.verses import VerseService
from .config import Settings
from .domain.ports import Cipher
from .domain.tutor_models import TutorModel
from .security import BcryptHasher, Totp


@dataclass
class Container:
    settings: Settings
    auth: AuthService
    mfa: MfaService
    menu: MenuService
    calendar: CalendarService
    inheritance: InheritanceService
    cyrano: CyranoService
    hub: HubService
    verses: VerseService
    tutor: TutorService
    tutor_models: TutorModelService
    aws_notes: AwsNotesService
    tfm_tutor: TfmTutorService
    tfm_notes: TfmNotesService
    gci_tutor: GciTutorService
    gci_notes: GciNotesService
    highlights: HighlightService
    glossary: GlossaryService
    speech: SpeechService
    session_factory: sessionmaker


@lru_cache
def _ssm_client(region: str):
    # Un sol client per als tres secrets: crear-ne un costa molta CPU i allarga l'arrencada.
    import boto3

    return boto3.client("ssm", region_name=region)


def _ssm_value(settings: Settings, name: str) -> str:
    ssm = _ssm_client(settings.aws_region)
    return ssm.get_parameter(Name=name, WithDecryption=True)["Parameter"]["Value"]


def database_url(settings: Settings) -> str:
    if settings.database_url_ssm_param:
        return _ssm_value(settings, settings.database_url_ssm_param)
    return settings.database_url


def resolved_settings(settings: Settings) -> Settings:
    """Còpia amb els secrets (sessió, clau de xifratge) ja llegits d'SSM (si està configurat)."""
    update = {}
    if settings.secret_key_ssm_param:
        update["secret_key"] = _ssm_value(settings, settings.secret_key_ssm_param)
    if settings.data_key_ssm_param:
        update["data_key"] = _ssm_value(settings, settings.data_key_ssm_param)
    return settings.model_copy(update=update) if update else settings


def make_cipher(settings: Settings) -> Cipher:
    if settings.data_key:
        return AesGcmCipher(settings.data_key)
    if settings.env == "local":
        return PlainCipher()  # només en local: sense clau, les dades es desen sense xifrar
    raise RuntimeError("Falta la clau de xifratge de les dades (ACALPERE_DATA_KEY[_SSM_PARAM]).")


def make_tutor(settings: Settings, model: Callable[[], TutorModel]):
    if settings.anthropic_api_key:  # local, sense Bedrock
        return AnthropicTutor(settings.anthropic_api_key, model)
    return BedrockTutor(model, settings.tutor_region)


def build_container(settings: Settings) -> Container:
    settings = resolved_settings(settings)
    url = database_url(settings)
    if settings.auto_migrate:
        from .migrate import upgrade

        upgrade(settings.database_url_unpooled or url)
    sf = make_session_factory(url)
    sites = SqlSiteRepository(sf)
    users = SqlUserRepository(sf)
    access = SqlAccessRepository(sf)
    contents = SqlContentRepository(sf)
    media = (
        S3MediaStore(settings.media_bucket, settings.aws_region)
        if settings.media_bucket
        else LocalMediaStore(Path(settings.media_dir))
    )
    tutor_models = TutorModelService(SqlTutorModelRepository(sf))
    tutor = make_tutor(settings, tutor_models.current)
    return Container(
        settings=settings,
        auth=AuthService(users, BcryptHasher()),
        mfa=MfaService(users, Totp(), SqlPasskeyRepository(sf), WebAuthnVerifier()),
        menu=MenuService(contents, access),
        calendar=CalendarService(SqlCalendarRepository(sf)),
        inheritance=InheritanceService(SqlInheritanceRepository(sf, make_cipher(settings))),
        cyrano=CyranoService(SqlCyranoRepository(sf), PdfPlayRenderer(), media),
        hub=HubService(sites, SqlAgentRepository(sf), access, users, contents),
        verses=VerseService(SqlVerseRepository(sf)),
        tutor=TutorService(tutor),
        tutor_models=tutor_models,
        aws_notes=AwsNotesService(
            SqlNeedRepository(sf),
            SqlMarkRepository(sf),
            tutor,
            SqlSavedRepository(sf),
            SqlAwsHighlightRepository(sf),
            SqlAwsExamMissRepository(sf),
        ),
        tfm_tutor=TfmTutorService(tutor),
        tfm_notes=TfmNotesService(SqlTfmMarkRepository(sf), SqlTfmSavedRepository(sf)),
        gci_tutor=GciTutorService(tutor),
        gci_notes=GciNotesService(
            SqlGciMarkRepository(sf), SqlGciSavedRepository(sf), SqlGciHighlightRepository(sf)
        ),
        highlights=HighlightService(SqlHighlightRepository(sf)),
        glossary=GlossaryService(
            SqlGlossaryRepository(sf),
            tutor,
            {
                "tfm": lambda query: TfmKnowledge().context(query, limit=3, max_chars=5000),
                "gci": lambda query: GciKnowledge().context(query, limit=3, max_chars=5000),
            },
        ),
        speech=SpeechService(
            PollySpeaker(settings.aws_region), TranscribeStreaming(settings.aws_region)
        ),
        session_factory=sf,
    )
