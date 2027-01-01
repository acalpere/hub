import pytest

from motfinal.application.poetic_synonyms import (
    PoeticSynonyms,
    SynonymsUnavailable,
    parse_proposals,
)
from motfinal.application.synonyms import LookupSynonyms
from motfinal.domain.text import clean_phrase


class Dictionary:
    def get_synonyms(self, word: str) -> tuple[str, ...]:
        return ("afligit", "melangiós", "de cor petit") if word == "trist" else ()


DICTIONARY = LookupSynonyms([Dictionary()])


def test_parse_keeps_only_short_clean_proposals() -> None:
    answer = (
        "Aquí tens:\n1. tendresa\n- **Delicadesa**\n• tendresa\natenció amable\n"
        "una frase massa llarga per a un vers\nlleu carícia\n\ncol·loqui"
    )
    assert parse_proposals(answer, "Atenció amable") == (
        "tendresa", "Delicadesa", "lleu carícia", "col·loqui",
    )


def test_single_words_first_in_poetic_order() -> None:
    prompts: list[str] = []

    def writer(system: str, prompt: str) -> str:
        prompts.append(prompt)
        return "ombrívol\namb l'ànima freda\nmelangiós"

    synonyms = PoeticSynonyms(DICTIONARY, writer)
    found = synonyms.execute("trist")
    assert found.poetic
    assert found.words == ("ombrívol", "melangiós", "amb l'ànima freda")
    assert "afligit" in prompts[0]
    assert synonyms.execute("Trist") == found and len(prompts) == 1  # desat


def test_without_model_words_use_the_dictionary_and_phrases_fail() -> None:
    answers = iter(["", "", "ombrívol"])
    failing = PoeticSynonyms(DICTIONARY, lambda *_: next(answers))
    for synonyms in (PoeticSynonyms(DICTIONARY), failing):
        assert synonyms.execute("trist").words == ("afligit", "melangiós", "de cor petit")
        with pytest.raises(SynonymsUnavailable):
            synonyms.execute("atenció amable")
    assert synonyms.execute("trist").poetic  # una fallada no es desa


def test_clean_phrase() -> None:
    assert clean_phrase("  «Atenció   amable». ") == "Atenció amable"
    assert clean_phrase("123 ?!") == ""
