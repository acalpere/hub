import json

import pytest

from acalpere.adapters.tutor import MAX_ROUNDS, BedrockTutor
from acalpere.application.library import SectionIndex
from acalpere.application.tfm_tutor import TfmKnowledge
from acalpere.domain.errors import Unavailable
from acalpere.domain.ports import Library
from acalpere.domain.tutor_models import BY_KEY, MODELS


def _block(index, start, *deltas):
    return [
        {"type": "content_block_start", "index": index, "content_block": start},
        *({"type": "content_block_delta", "index": index, "delta": d} for d in deltas),
        {"type": "content_block_stop", "index": index},
    ]


def _stop(reason):
    return [{"type": "message_delta", "delta": {"stop_reason": reason}}, {"type": "message_stop"}]


THINKING = _block(
    0,
    {"type": "thinking", "thinking": "", "signature": ""},
    {"type": "thinking_delta", "thinking": ""},
    {"type": "signature_delta", "signature": "firma"},
)
TEXT = [
    *THINKING,
    *_block(
        1,
        {"type": "text", "text": ""},
        {"type": "text_delta", "text": "Hola"},
        {"type": "text_delta", "text": " món "},
    ),
    *_stop("end_turn"),
]
OPEN = [
    *THINKING,
    *_block(
        1,
        {"type": "tool_use", "id": "t1", "name": "obre_apartats", "input": {}},
        {"type": "input_json_delta", "partial_json": '{"apartats": ["5'},
        {"type": "input_json_delta", "partial_json": '.6"]}'},
    ),
    *_stop("tool_use"),
]


class FakeBedrock:
    def __init__(self, *replies):
        self.replies = list(replies)
        self.requests = []

    def invoke_model_with_response_stream(self, modelId, body):
        self.requests.append((modelId, json.loads(body)))
        events = self.replies.pop(0)
        return {"body": iter([{"chunk": {"bytes": json.dumps(e).encode()}} for e in events])}


def _tutor(fake, key="opus-5-6"):
    return BedrockTutor(lambda: BY_KEY[key], "eu-west-1", client=fake)


ARGS = ("S3", "Classes", "Q", [])


def test_the_model_answers_whole_and_in_pieces():
    fake = FakeBedrock(TEXT, TEXT)
    assert _tutor(fake).answer(*ARGS, images=[b"png"]) == "Hola món"
    assert list(_tutor(fake).stream(*ARGS)) == ["Hola", " món "]
    model_id, body = fake.requests[0]
    assert model_id == "global.anthropic.claude-opus-5-6"
    assert body["output_config"] == {"effort": "low"}
    assert "temperature" not in body  # Opus 5.6 la rebutja
    assert [b["type"] for b in body["messages"][-1]["content"]] == ["image", "text"]
    assert fake.requests[1][1]["output_config"] == {"effort": "medium"}


def test_the_small_old_model_gets_no_effort():
    fake = FakeBedrock(TEXT)
    _tutor(fake, "haiku-4-5").answer(*ARGS)
    assert fake.requests[0][0].startswith("eu.") and "output_config" not in fake.requests[0][1]


def test_the_model_can_open_sections_before_answering():
    fake = FakeBedrock(OPEN, TEXT)
    asked = []

    def read(wanted):
        asked.append(wanted)
        return "text del 5.6"

    assert _tutor(fake).answer(*ARGS, library=Library("d", read)) == "Hola món"
    assert asked == [["5.6"]]
    assistant, results = fake.requests[1][1]["messages"][-2:]
    assert assistant["content"] == [
        {"type": "thinking", "thinking": "", "signature": "firma"},
        {"type": "tool_use", "id": "t1", "name": "obre_apartats", "input": {"apartats": ["5.6"]}},
    ]
    assert results["content"][0]["content"] == "text del 5.6"


def test_a_model_that_never_stops_opening_sections_ends():
    fake = FakeBedrock(*[OPEN] * 9)
    with pytest.raises(Unavailable):
        _tutor(fake).answer(*ARGS, library=Library("d", lambda _: "x"))
    assert len(fake.requests) == MAX_ROUNDS + 2


def test_failures_and_refusals_are_unavailable():
    with pytest.raises(Unavailable):
        list(_tutor(object()).stream(*ARGS))
    with pytest.raises(Unavailable, match="ha preferit no respondre"):
        _tutor(FakeBedrock(_stop("refusal"))).answer(*ARGS)
    broken = FakeBedrock()
    broken.invoke_model_with_response_stream = lambda **_: {
        "body": iter([{"throttlingException": {"message": "massa peticions"}}])
    }
    with pytest.raises(Unavailable):
        _tutor(broken).answer(*ARGS)


class Denied(Exception):
    response = {"Error": {"Code": "AccessDeniedException"}}


class ClosedBedrock(FakeBedrock):
    """AWS només deixa fer servir els models de la generació 4."""

    def invoke_model_with_response_stream(self, modelId, body):
        if "-4-" not in modelId:
            self.requests.append((modelId, None))
            raise Denied("not available for this account")
        return super().invoke_model_with_response_stream(modelId, body)


def test_a_closed_model_is_replaced_until_aws_opens_it():
    fake = ClosedBedrock(OPEN, TEXT, TEXT)
    tutor = _tutor(fake)
    assert tutor.answer(*ARGS, library=Library("d", lambda _: "x")) == "Hola món"
    ids = [model_id.split("claude-")[1] for model_id, _ in fake.requests]
    assert ids == ["opus-5-6", "sonnet-4-6", "sonnet-4-6"]
    assert "output_config" not in fake.requests[1][1]
    assert tutor.answer(*ARGS) == "Hola món"  # no torna a preguntar per Opus de seguida
    assert len(fake.requests) == 4
    tutor._closed.clear()  # ha passat l'estona i AWS ja l'ha obert
    tutor._client = opened = FakeBedrock(TEXT)
    assert tutor.answer(*ARGS) == "Hola món"
    assert opened.requests[0][0].endswith("opus-5-6")


def test_settings_tell_which_model_really_answers(admin, client, container):
    container.tutor_models.is_open = _tutor(ClosedBedrock(TEXT, TEXT)).is_open
    r = client.get("/api/v1/study/models").json()
    assert (r["current"], r["answering"]) == ("opus-5-6", "sonnet-4-6")
    assert {x["key"] for x in r["models"] if x["open"]} == {"haiku-4-5", "sonnet-4-6"}


def test_memory_sections_are_opened_by_number_or_title():
    knowledge = TfmKnowledge().library
    assert "5.6 Resultats a prova" in knowledge.index()
    assert knowledge.read(["5.6"]).startswith("APARTAT: 5.6 Resultats a prova")
    assert "APARTAT: 5.1 " not in knowledge.read(["5.10 Cost i temps"])
    chapter = knowledge.read(["7"])
    assert "7. Troballes" in chapter and "7.6 " in chapter
    assert knowledge.read(["Glossari"]).startswith("APARTAT: Glossari")
    assert "no és a l'índex" in knowledge.read(["99.9", ""])


def test_sections_of_several_documents_do_not_mix():
    library = SectionIndex([
        {"title": "1. Inici", "text": "a", "document": "Llei 39"},
        {"title": "1. Inici", "text": "b", "document": "Guia"},
    ])
    assert library.index() == "Llei 39 › 1. Inici\nGuia › 1. Inici"
    assert library.read(["Guia › 1"]) == "APARTAT: Guia › 1. Inici\nb"
    assert library.read(["1"]).count("APARTAT") == 2


def test_the_model_is_chosen_in_settings_and_used_everywhere(admin, client, container):
    container.tutor_models.is_open = lambda _: True
    r = client.get("/api/v1/study/models").json()
    assert r["current"] == r["answering"] == "opus-5-6"
    assert [x["key"] for x in r["models"]] == [x.key for x in MODELS]
    assert all(x["question_cost"] > 0 for x in r["models"])
    assert client.put("/api/v1/study/model", json={"model": "sonnet-5-6"}).status_code == 200
    assert client.get("/api/v1/study/models").json()["current"] == "sonnet-5-6"
    used = {s._tutor._tutor._model().key for s in (container.tutor, container.tfm_tutor, container.gci_tutor)}
    assert used == {"sonnet-5-6"}
    assert client.put("/api/v1/study/model", json={"model": "gpt"}).status_code == 400


def test_the_model_is_closed_to_non_admins(germa, client):
    assert client.get("/api/v1/study/models").status_code == 403
    assert client.put("/api/v1/study/model", json={"model": "opus-5-6"}).status_code == 403
