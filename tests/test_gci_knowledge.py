from acalpere.application.gci_tutor import GciKnowledge


def test_gci_knowledge_contains_complete_program_and_official_exam_material():
    knowledge = GciKnowledge()
    assert len(knowledge.data["blocks"]) == 4
    assert len(knowledge.topics) == 58
    assert len(knowledge.data["exams"]) == 4
    source_ids = {source["id"] for source in knowledge.data["sources"]}
    assert set(knowledge.data["exams"]) <= source_ids
    assert "Cuestionario-GSI-L%201ej.pdf" in next(
        source["url"] for source in knowledge.data["sources"] if source["id"] == "inap-test-2026"
    )


def test_gci_retrieval_finds_the_requested_topic_and_sources():
    context = GciKnowledge().context("Bloc 4 Tema 12 VPN criptografia")
    assert "TEMA 12: Seguretat en xarxes" in context
    assert "CCN-STIC" in context


def test_gci_topic_one_is_not_confused_with_topic_ten_or_seven():
    knowledge = GciKnowledge()
    query = "Bloc 1 · Tema 1 · Constitució, drets fonamentals i Corona"
    assert knowledge.topic_for(query)["slug"] == "b1-t1"
    assert knowledge.topic_for("Bloc 1 · Tema 10 · Cooperació")["slug"] == "b1-t10"
    context = knowledge.context(query)
    assert context.startswith("BLOC 1: Organització de l'Estat i administració electrònica\nTEMA 1: Constitució")


def test_gci_tutor_tells_the_model_which_topic_is_open():
    seen = {}

    class FakeTutor:
        def answer(self, title, instruction, question, turns, max_tokens=None, **_):
            seen.update(instruction=instruction, question=question)
            return "ok"

    from acalpere.application.gci_tutor import GciTutorService

    GciTutorService(FakeTutor()).ask("Bloc 1 · Tema 1 · Constitució, drets fonamentals i Corona", "Estructura de la Constitució", "", [])
    assert "TEMA DE LA CONVERSA" in seen["instruction"]
    assert "Tema 1 del Bloc 1: Constitució" in seen["instruction"]
    assert "Constitució" in seen["question"]
