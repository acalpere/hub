"""Phrasal verbs: la llista, el repàs espaiat, els verbs propis i el que escriu el tutor."""

import json
from datetime import UTC, date, datetime, timedelta

import pytest
from conftest import login

from acalpere.application.phrasal import base_verbs
from acalpere.domain.phrasal import GROUPS, TYPES, mentions, review, valid_example

URL = "/api/v1/phrasal"
TODAY = datetime.now(UTC).date()
DROP_BY = {
    "verb": "drop by",
    "forms": ["drop", "drops", "dropped", "dropping"],
    "type": "I",
    "meaning": "passar un moment per casa d'algú",
    "examples": [
        {"en": "She [dropped by] yesterday.", "ca": "Ahir va passar un moment."},
        {"en": "This one is wrong.", "ca": "Aquesta no serveix."},
    ],
}


class FakeTutor:
    def __init__(self):
        self.reply = ""
        self.calls = []

    def answer(self, service, concept, question, history, **extra):
        self.calls.append((concept, question))
        return self.reply

    def stream(self, *args, **extra):
        yield self.answer(*args, **extra)

    def warm(self):
        pass


@pytest.fixture
def tutor(container, client):
    login(client)
    container.phrasal._tutor = FakeTutor()
    return container.phrasal._tutor


def verbs(client):
    return {v["verb"]: v for v in client.get(f"{URL}/verbs").json()}


def answer(client, key, right, today=TODAY):
    body = {"key": key, "right": right, "today": today.isoformat()}
    return client.post(f"{URL}/reviews", json=body)


def test_every_verb_has_marked_examples_that_match():
    found = base_verbs()
    assert len(found) >= 150
    assert len({v.key for v in found}) == len(found)
    for verb in found:
        assert verb.group in GROUPS and verb.type in TYPES and verb.meaning
        assert len(verb.examples) == 2, verb.verb
        for example in verb.examples:
            assert valid_example(verb, example), example
            plain = example["en"].replace("[", "").replace("]", "").lower()
            words = "".join(c if c.isalpha() else " " for c in plain).split()
            assert mentions(verb, words), example


def test_a_verb_is_known_after_four_right_answers_on_the_days_it_was_due():
    day, card = date(2026, 1, 1), None
    waits = []
    for _ in range(5):
        card = review("give-up", True, day, card)
        waits.append((card.due - day).days)
        again = review("give-up", True, day, card)  # repetir-lo el mateix dia no el fa pujar
        assert (again.box, again.due, again.seen) == (card.box, card.due, card.seen + 1)
        day = card.due
    assert waits == [1, 3, 7, 16, 35]
    failed = review("give-up", False, day, card)
    assert (failed.box, failed.due) == (1, day + timedelta(days=1))
    assert failed.started == date(2026, 1, 1)


def test_progress_is_saved(tutor, client):
    assert verbs(client)["give up"]["card"] is None
    body = {"key": "give-up", "answer": "si", "today": TODAY.isoformat()}
    assert client.put(f"{URL}/cards", json=body).json()["box"] == 4
    assert answer(client, "find-out", True).json()["box"] == 1
    now = verbs(client)
    assert now["give up"]["card"]["seen"] == 0
    assert now["find out"]["card"]["due"] == (TODAY + timedelta(days=1)).isoformat()
    assert answer(client, "no-existeix", True).status_code == 404
    assert answer(client, "give-up", True, TODAY + timedelta(days=9)).status_code == 400


def test_own_verb_is_written_by_the_tutor_and_can_be_removed(tutor, client):
    tutor.reply = f"Aquí la tens:\n{json.dumps(DROP_BY)}"
    created = client.post(f"{URL}/verbs", json={"verb": " Dropped  by "})
    assert created.status_code == 201
    assert created.json()["own"] and len(created.json()["examples"]) == 1
    assert next(iter(verbs(client))) == "drop by"
    assert client.post(f"{URL}/verbs", json={"verb": "drop by"}).status_code == 409
    answer(client, "drop-by", True)
    assert client.delete(f"{URL}/verbs/drop-by").status_code == 204
    assert "drop by" not in verbs(client)
    assert client.delete(f"{URL}/verbs/give-up").status_code == 404


@pytest.mark.parametrize(
    ("text", "reply", "status"),
    [
        ("give up", "", 409),
        ("give", "", 400),
        ("rendir-se", "", 400),
        ("table up", '{"verb": ""}', 400),
        ("drop by", "no ho sé", 503),
        ("drop by", json.dumps({**DROP_BY, "examples": []}), 503),
    ],
)
def test_own_verb_that_cannot_be_added(tutor, client, text, reply, status):
    tutor.reply = reply
    assert client.post(f"{URL}/verbs", json={"verb": text}).status_code == status
    assert len(verbs(client)) == len(base_verbs())


def test_fresh_examples_keep_only_the_good_ones(tutor, client):
    tutor.reply = json.dumps(
        [
            {"verb": "give up", "en": "Never [give] it [up].", "ca": "No ho deixis mai."},
            {"verb": "find out", "en": "I [found] it.", "ca": "Ho vaig trobar."},
            "res",
        ]
    )
    found = client.post(f"{URL}/quiz", json={"keys": ["give-up", "find-out"]}).json()["examples"]
    assert found == {"give-up": {"en": "Never [give] it [up].", "ca": "No ho deixis mai."}}
    assert "I [gave up] coffee last year." in tutor.calls[-1][1]


def test_assistant_knows_the_verb_and_the_progress(tutor, client):
    tutor.reply = "Resposta"
    answer(client, "find-out", False)
    asked = client.post(f"{URL}/tutor", json={"question": "Què vol dir «she gave it up»?"})
    assert asked.json() == {"answer": "Resposta"}
    concept, _ = tutor.calls[-1]
    assert "give up: deixar de fer" in concept and "Estic aprenent: find out." in concept


def test_conversation_is_in_english_until_the_correction(tutor, client):
    tutor.reply = "Hi!"
    body = {"topic": "Travel", "concept": "set off", "level": "conversa", "question": "Hello"}
    assert '"done": true' in client.post(f"{URL}/tutor/stream", json=body).text
    assert "Reply ONLY in English" in tutor.calls[-1][1]
    client.post(f"{URL}/tutor", json={**body, "question": "Acabem la conversa i corregeix-me."})
    assert "respon en català" in tutor.calls[-1][1]


def test_saved_answers(tutor, client):
    saved = client.post(f"{URL}/saved", json={"question": "Q", "answer": "A"}).json()
    assert [s["question"] for s in client.get(f"{URL}/saved").json()] == ["Q"]
    assert client.get("/api/v1/gci/saved").json() == []
    assert client.delete(f"{URL}/saved/{saved['id']}").status_code == 204


def test_phrasal_is_closed_to_non_admins(client):
    login(client, "Jordi", "altra-clau-prova")
    assert client.get(f"{URL}/verbs").status_code == 403
