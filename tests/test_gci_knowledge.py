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
