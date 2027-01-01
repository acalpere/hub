"""Models de Claude que poden fer servir els assistents d'estudi, amb el que costen."""

from __future__ import annotations

from dataclasses import dataclass

# Mida habitual d'una pregunta (tokens d'entrada i de sortida), per dir quant costa. La de la
# generació 4 està mesurada amb preguntes reals del TFM, AWS i GSI (24-12-2026). Els models nous
# compten més tokens pel mateix text i pensen abans de respondre: la seva és una estimació.
QUESTION = (10000, 2200)
QUESTION_GEN_4 = (8000, 1300)


@dataclass(frozen=True)
class TutorModel:
    key: str
    name: str
    bedrock_id: str
    api_id: str  # a l'API d'Anthropic (en local)
    price_in: float  # dòlars per milió de tokens (AWS, eu-west-1, sense impostos)
    price_out: float
    summary: str
    thinks: bool = True  # pensa abans de respondre i admet el nivell d'esforç

    @property
    def in_eu(self) -> bool:
        """Es processa sempre a la UE; si no, a qualsevol regió d'AWS."""
        return self.bedrock_id.startswith("eu.")

    @property
    def question_cost(self) -> float:
        """Dòlars, aproximats, d'una pregunta normal."""
        tokens_in, tokens_out = QUESTION if self.thinks else QUESTION_GEN_4
        return (tokens_in * self.price_in + tokens_out * self.price_out) / 1_000_000


# Del més barat al més car.
MODELS = (
    TutorModel(
        "haiku-5-5", "Haiku 5.5", "eu.anthropic.claude-haiku-5-5", "claude-haiku-5-5",
        0.11, 0.55, "El més barat i ràpid. Per a dubtes curts.",
    ),
    TutorModel(
        "haiku-4-5", "Haiku 4.5", "eu.anthropic.claude-haiku-4-5-20251001-v1:0",
        "claude-haiku-4-5", 1.10, 5.50, "El petit d'abans. Ràpid, però explica menys.",
        thinks=False,
    ),
    TutorModel(
        "sonnet-5-6", "Sonnet 5.6", "global.anthropic.claude-sonnet-5-6", "claude-sonnet-5-6",
        2.0, 10.0, "El del mig: explica bé i costa la meitat que l'Opus.",
    ),
    TutorModel(
        "sonnet-4-6", "Sonnet 4.6", "eu.anthropic.claude-sonnet-4-6", "claude-sonnet-4-6",
        3.30, 16.50, "El Sonnet anterior. Explica bé i respon sense pensar-s'ho abans.",
        thinks=False,
    ),
    TutorModel(
        "opus-5-6", "Opus 5.6", "global.anthropic.claude-opus-5-6", "claude-opus-5-6",
        4.0, 20.0, "Explica amb més profunditat. És el que respon al xat de Claude.",
    ),
    TutorModel(
        "opus-5-5", "Opus 5.5", "eu.anthropic.claude-opus-5-5", "claude-opus-5-5",
        4.40, 22.0, "L'Opus anterior, processat sempre a la Unió Europea.",
    ),
    TutorModel(
        "fable-5-2", "Fable 5.2", "global.anthropic.claude-fable-5-2", "claude-fable-5-2",
        8.0, 40.0, "El més capaç i el més car. Per quan l'Opus es quedi curt.",
    ),
)  # fmt: skip
BY_KEY = {model.key: model for model in MODELS}
DEFAULT_MODEL = "opus-5-6"
REVIEW_MODEL = "sonnet-5-6"  # adapta «Decisions», glossari… quan es puja una memòria nova del TFM

POEMS_MODEL = "sonnet-5-6"  # sinònims de Poemes: respon en pocs segons i coneix bé el català


def stand_ins(model: TutorModel) -> tuple[TutorModel, ...]:
    """Qui respon, per ordre, mentre AWS no deixa fer servir el model triat en aquest compte."""
    keys = ("haiku-4-5",) if model.key.startswith("haiku") else ("sonnet-4-6", "haiku-4-5")
    return tuple(BY_KEY[key] for key in keys if key != model.key)
