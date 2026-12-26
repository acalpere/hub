"""Documentació de cada aprenentatge: el que s'hi afegeix entra a l'assistent, i el que es treu en surt."""

import pytest
from conftest import login

from acalpere.application.study_library import CHUNK, DocumentIndex, StudyLibrary, _split
from acalpere.domain.study import StudyDocument

URL = "/api/v1/study"


class FakeTutor:
    def __init__(self):
        self.concept = self.question = self.library = None

    def answer(self, service, concept, question, history, library=None, **_):
        self.concept, self.question, self.library = concept, question, library
        return "Una resposta."

    def stream(self, *args, **extra):
        yield self.answer(*args, **extra)


@pytest.fixture
def model(container, client):
    login(client)
    fake = FakeTutor()
    for service in (container.tutor, container.tfm_tutor, container.gci_tutor):
        service._tutor._tutor = fake  # el model, sota dels documents de cada app
    container.glossary._tutor = fake
    return fake


def add(client, area="aws", filename="Apunts.pdf", text="El servei Zirconi replica les dades cada nit."):
    body = {"filename": filename, "sections": [{"title": "Zirconi", "text": text}]}
    response = client.post(f"{URL}/{area}/documents", json=body)
    assert response.status_code == 201, response.text
    return response.json()["id"]


def listed(client, area):
    return next(a for a in client.get(f"{URL}/documents").json() if a["area"] == area)


def ask(client, area="aws", question="Quan replica les dades Zirconi?"):
    path = f"/api/v1/{area}/tutor/stream"
    assert client.post(path, json={"service": "", "question": question, "history": []}).status_code == 200


@pytest.mark.parametrize("area", ["aws", "tfm", "gci"])
def test_what_you_add_reaches_the_assistant_and_what_you_remove_leaves(model, client, area):
    ask(client, area)
    assert "HE AFEGIT" not in model.question
    document = add(client, area)
    ask(client, area)
    assert "«Apunts.pdf»" in model.question and "replica les dades cada nit" in model.question
    assert "cada nit" in model.library.read(["Apunts.pdf › Zirconi"])

    client.put(f"{URL}/documents/{document}", json={"enabled": False})
    ask(client, area)
    assert "Apunts.pdf" not in model.question
    client.put(f"{URL}/documents/{document}", json={"enabled": True})
    ask(client, area)
    assert "Apunts.pdf" in model.question

    assert client.delete(f"{URL}/documents/{document}").status_code == 204
    ask(client, area)
    assert "Apunts.pdf" not in model.question
    assert listed(client, area)["documents"] == []


def test_each_app_has_its_own_documents(model, client):
    add(client, "gci")
    ask(client, "aws")
    assert "Apunts.pdf" not in model.question


def test_the_tfm_can_open_both_the_memory_and_the_documents(model, client):
    add(client, "tfm")
    ask(client, "tfm")
    read = model.library.read(["5.6", "Apunts.pdf › Zirconi"])
    assert "Resultats a prova" in read and "cada nit" in read


def test_the_glossary_also_uses_them(model, client):
    add(client)
    client.post("/api/v1/glossary/aws", json={"term": "Zirconi"})
    assert "cada nit" in model.concept


def test_same_name_is_a_new_version(model, client):
    add(client)
    add(client, filename="apunts.pdf", text="Zirconi ara replica cada hora.")
    [document] = listed(client, "aws")["documents"]
    assert document["filename"] == "apunts.pdf"
    ask(client)
    assert "cada hora" in model.question and "cada nit" not in model.question


def test_sources_that_came_with_the_app(model, client):
    assert listed(client, "tfm")["sources"][0]["fixed"]
    boe = next(s for s in listed(client, "gci")["sources"] if s["key"] == "boe-programa")
    question = {"topic": "Bloc 1 · Tema 1", "question": "Què entra?", "history": []}
    client.post("/api/v1/gci/tutor", json=question)
    assert boe["url"] in model.concept
    assert client.put(f"{URL}/gci/sources/boe-programa", json={"enabled": False}).status_code == 204
    client.post("/api/v1/gci/tutor", json=question)
    assert boe["url"] not in model.concept
    assert client.put(f"{URL}/tfm/sources/memoria", json={"enabled": False}).status_code == 400


def test_bad_documents_are_refused(model, client):
    empty = {"filename": "Escanejat.pdf", "sections": [{"title": "Pàgina 1", "text": " "}]}
    refused = client.post(f"{URL}/aws/documents", json=empty)
    assert refused.status_code == 400 and "escanejat" in refused.json()["error"]
    assert client.post(f"{URL}/cuina/documents", json=empty).status_code == 404
    assert client.delete(f"{URL}/documents/99").status_code == 404


def test_only_admins(germa, client):
    assert client.get(f"{URL}/documents").status_code == 403


def test_search_finds_the_right_piece():
    sections = [{"title": f"Tema {n}", "text": f"Paraula comuna. Contingut del número {n}."} for n in range(50)]
    sections.append({"title": "Kerberos", "text": "Paraula comuna. El tiquet caduca al cap de deu hores."})
    index = DocumentIndex([StudyDocument(1, "aws", "a.pdf", sections=sections)])
    assert index.search("Quan caduca el tiquet de Kerberos?")[0][1] == "Kerberos"
    assert index.search("Quina hora és a Tòquio?") == []


def test_long_paragraphs_are_split_without_losing_text():
    text = " ".join(f"mot{n}" for n in range(3000))
    pieces = _split(f"Inici\n{text}\nFinal")
    assert max(map(len, pieces)) <= CHUNK + 10
    assert " ".join(" ".join(pieces).split()) == f"Inici {text} Final"


def test_the_index_is_built_once(container, client):
    login(client)
    add(client)
    library: StudyLibrary = container.study_library
    assert library.index("aws") is library.index("aws")


def test_a_quiz_about_one_document_uses_only_that_one(model, client):
    path = "/api/v1/aws/quiz"
    quiz = {"topic": "Document: Apunts.pdf", "level": "basic", "count": 3}
    assert client.post(path, json=quiz).status_code == 400  # encara no hi és
    add(client)
    add(client, filename="Altres.pdf", text="El servei Bauxita fa còpies cada mes.")
    client.post(path, json=quiz)
    assert "cada nit" in model.question and "cada mes" not in model.question
    client.post(path, json={**quiz, "topic": "Tots els meus documents"})
    assert "cada nit" in model.question and "cada mes" in model.question
    client.post(path, json={**quiz, "topic": "Bauxita"})
    assert "cada mes" in model.question and "cada nit" not in model.question


def test_a_quiz_searches_its_topic_and_not_its_instructions(model, client):
    add(client, text="Un escenari breu i concret d'examen, amb els motius i les contrapartides.")
    add(client, filename="S3.pdf", text="Els objectes de l'S3 Glacier triguen hores.")
    client.post("/api/v1/aws/quiz", json={"topic": "Amazon S3", "level": "basic", "count": 3})
    assert "Glacier" in model.question
    assert "Un escenari breu i concret d'examen" not in model.question


def test_a_sample_takes_from_every_document():
    many = [
        StudyDocument(n, "aws", f"{n}.pdf", sections=[{"title": f"T{i}", "text": f"text {i}"} for i in range(20)])
        for n in range(4)
    ]
    index = DocumentIndex(many)
    assert {name for name, _, _ in index.sample()} == {"0.pdf", "1.pdf", "2.pdf", "3.pdf"}
    assert {name for name, _, _ in index.sample("2.pdf")} == {"2.pdf"}
    assert index.sample("no-hi-es.pdf") == []


def test_there_is_a_limit_but_a_new_version_always_fits(model, client, monkeypatch):
    monkeypatch.setattr("acalpere.application.study_library.MAX_DOCUMENTS", 1)
    add(client)
    add(client, text="Una altra versió.")
    body = {"filename": "Un altre.pdf", "sections": [{"title": "a", "text": "b"}]}
    assert client.post(f"{URL}/aws/documents", json=body).status_code == 400
