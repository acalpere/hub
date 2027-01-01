"""Arrel de composició: l'únic lloc on els ports es connecten amb els adaptadors."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from sqlalchemy.orm import sessionmaker

from .adapters.costs import CostExplorer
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
    SqlCostRepository,
    SqlCyranoRepository,
    SqlGciHighlightRepository,
    SqlGciMarkRepository,
    SqlGciSavedRepository,
    SqlGlossaryRepository,
    SqlHighlightRepository,
    SqlInheritanceRepository,
    SqlMarkRepository,
    SqlMemoryRepository,
    SqlNeedRepository,
    SqlPasskeyRepository,
    SqlPhrasalRepository,
    SqlPhrasalSavedRepository,
    SqlSavedRepository,
    SqlSiteRepository,
    SqlSpendingRepository,
    SqlStudyDocumentRepository,
    SqlTfmMarkRepository,
    SqlTfmSavedRepository,
    SqlTutorModelRepository,
    SqlUserRepository,
    SqlVerseRepository,
)
from .adapters.speech import PollySpeaker
from .adapters.spending import CloudWatchUsage, EcbRate
from .adapters.transcribe import TranscribeStreaming
from .adapters.tutor import AnthropicTutor, BedrockTutor
from .application.auth import AuthService
from .application.aws_notes import AwsNotesService
from .application.calendar import CalendarService
from .application.costs import CostService
from .application.cyrano import CyranoService
from .application.gci_notes import GciNotesService
from .application.gci_tutor import GciKnowledge, GciTutorService
from .application.glossary import GlossaryService
from .application.highlights import HighlightService
from .application.hub import HubService
from .application.inheritance import InheritanceService
from .application.menu import MenuService
from .application.mfa import MfaService
from .application.phrasal import PhrasalService, base_verbs
from .application.prepositions import PrepositionsService, guide, guide_context
from .application.speech import SpeechService
from .application.spending import SpendingService
from .application.study_library import DocumentedTutor, StudyLibrary
from .application.tfm_memory import TfmMemoryService
from .application.tfm_notes import TfmNotesService
from .application.tfm_tutor import TfmTutorService
from .application.tutor import TutorService
from .application.tutor_models import TutorModelService
from .application.verses import VerseService
from .config import Settings
from .domain.ports import Cipher
from .domain.study import StudySource
from .domain.tutor_models import BY_KEY, POEMS_MODEL, REVIEW_MODEL, TutorModel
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
    spending: SpendingService
    costs: CostService
    aws_notes: AwsNotesService
    tfm_tutor: TfmTutorService
    tfm_notes: TfmNotesService
    tfm_memory: TfmMemoryService
    study_library: StudyLibrary
    gci_tutor: GciTutorService
    gci_notes: GciNotesService
    phrasal: PhrasalService
    prepositions: PrepositionsService
    highlights: HighlightService
    glossary: GlossaryService
    speech: SpeechService
    poems_writer: Callable[[str, str], str]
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


def study_sources(
    documents: SqlStudyDocumentRepository, memory: TfmMemoryService, gci: GciKnowledge
) -> dict[str, Callable[[], list[StudySource]]]:
    """Les fonts que cada app d'estudi ja porta, tal com es veuen a Gestió › General."""

    def tfm() -> list[StudySource]:
        data = memory.knowledge().data
        name, day = str(data.get("source", "")), str(data.get("imported_at", ""))[:10].split("-")
        detail = "La memòria del TFM"
        if len(day) == 3:
            detail += " · afegida el " + "/".join(str(int(part)) for part in reversed(day))
        return [StudySource("memoria", name, detail, fixed=True, url="/tfm/memoria")]

    def aws() -> list[StudySource]:
        detail = "Serveis, arquitectures i necessitats que ja hi ha a l'app"
        return [StudySource("apunts", "Apunts d'AWS", detail, fixed=True, url="/aws")]

    def gsi() -> list[StudySource]:
        off = documents.sources_off("gci")
        guide = StudySource(
            "programa", "Programa i resums dels temes", "Els que ja hi ha a l'app", fixed=True
        )
        return [
            guide,
            *(
                StudySource(s["id"], s["title"], s["kind"], s["id"] not in off, url=s["url"])
                for s in gci.data.get("sources", [])
            ),
        ]

    def phrasal() -> list[StudySource]:
        detail = f"{len(base_verbs())} verbs amb exemples, i els que hi afegeixes"
        return [
            StudySource("verbs", "Llista de verbs", detail, fixed=True, url="/phrasal/llista"),
            *prepositions(),
        ]

    def prepositions() -> list[StudySource]:
        detail = "Quan va cada preposició i quan no en cal cap"
        url = "/angles/preposicions"
        return [StudySource("at-in-on", guide().title, detail, fixed=True, url=url)]

    return {"tfm": tfm, "aws": aws, "gci": gsi, "phrasal": phrasal, "prepositions": prepositions}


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
    tutor_models.is_open = tutor.is_open
    # Repassar el contingut amb una memòria nova és feina mecànica: la fa el model més barat.
    reviewer = make_tutor(settings, lambda: BY_KEY[REVIEW_MODEL])
    dollars_per_euro = EcbRate()
    spending = SpendingService(
        SqlSpendingRepository(sf),
        dollars_per_euro,
        # El compte d'AWS és un de sol per a dev i prod: el que ja s'havia gastat va a prod.
        **({"earlier": CloudWatchUsage(settings.tutor_region)} if settings.env == "prod" else {}),
    )
    tutor.on_usage = reviewer.on_usage = spending.answered
    speech = SpeechService(
        PollySpeaker(settings.aws_region), TranscribeStreaming(settings.aws_region)
    )
    speech.on_read = spending.read_aloud
    tfm_memory = TfmMemoryService(SqlMemoryRepository(sf), reviewer)
    documents = SqlStudyDocumentRepository(sf)
    gci_knowledge = GciKnowledge(off=lambda: documents.sources_off("gci"))
    library = StudyLibrary(documents, study_sources(documents, tfm_memory, gci_knowledge))
    # Cada app té el seu tutor: el mateix model, amb els documents d'aquella app.
    aws_tutor, tfm_tutor, gci_tutor, phrasal_tutor, prepositions_tutor = (
        DocumentedTutor(tutor, library, area) 
        for area in ("aws", "tfm", "gci", "phrasal", "prepositions")
    )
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
        tutor_models=tutor_models,
        spending=spending,
        costs=CostService(SqlCostRepository(sf), CostExplorer(), dollars_per_euro),
        tutor=TutorService(aws_tutor),
        aws_notes=AwsNotesService(
            SqlNeedRepository(sf),
            SqlMarkRepository(sf),
            aws_tutor,
            SqlSavedRepository(sf),
            SqlAwsHighlightRepository(sf),
            SqlAwsExamMissRepository(sf),
        ),
        tfm_tutor=TfmTutorService(tfm_tutor, tfm_memory.knowledge),
        tfm_memory=tfm_memory,
        study_library=library,
        tfm_notes=TfmNotesService(SqlTfmMarkRepository(sf), SqlTfmSavedRepository(sf)),
        gci_tutor=GciTutorService(gci_tutor, gci_knowledge),
        gci_notes=GciNotesService(
            SqlGciMarkRepository(sf), SqlGciSavedRepository(sf), SqlGciHighlightRepository(sf)
        ),
        phrasal=PhrasalService(
            SqlPhrasalRepository(sf), SqlPhrasalSavedRepository(sf, "phrasal"), phrasal_tutor
        ),
        prepositions=PrepositionsService(
            SqlPhrasalSavedRepository(sf, "prepositions"), prepositions_tutor
        ),
        highlights=HighlightService(SqlHighlightRepository(sf)),
        glossary=GlossaryService(
            SqlGlossaryRepository(sf),
            tutor,
            {
                "tfm": lambda query: tfm_memory.knowledge().context(query, limit=3, max_chars=5000)
                + library.context("tfm", query),
                "gci": lambda query: gci_knowledge.context(query, limit=3, max_chars=5000)
                + library.context("gci", query),
                "aws": lambda query: library.context("aws", query),
                "phrasal": lambda query: library.context("phrasal", query),
                "prepositions": lambda query: guide_context(query)
                + library.context("prepositions", query),
            },
            seeds={"tfm": tfm_memory.glossary},
        ),
        speech=speech,
        # No compta a la despesa dels assistents d'estudi: surt a Gestió › Costos.
        poems_writer=make_tutor(settings, lambda: BY_KEY[POEMS_MODEL]).write,
        session_factory=sf,
    )
