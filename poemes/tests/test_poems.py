from datetime import UTC, datetime, timedelta

from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from motfinal.adapters.persistence.models import Base
from motfinal.adapters.persistence.poem_repository import SqlAlchemyPoemRepository
from motfinal.application.poems import InvalidReference, ManagePoems, PoemNotFound
from motfinal.domain.models import PoemStatus


def test_poem_lifecycle_records_dates() -> None:
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    times = iter(datetime(2026, 11, 16, 10, tzinfo=UTC) + timedelta(hours=h) for h in range(10))
    with Session(engine) as session:
        poems = ManagePoems(SqlAlchemyPoemRepository(session), clock=lambda: next(times))
        poem = poems.create(" Mar ", "vers u\nvers dos", PoemStatus.IN_PROGRESS)
        assert poem.title == "Mar"
        assert poem.finished_at is None

        saved = poems.save(poem.id, "Mar", "vers u", PoemStatus.IN_PROGRESS)
        assert saved.status_changed_at == poem.status_changed_at
        assert saved.updated_at > poem.updated_at

        finished = poems.save(poem.id, "Mar", "vers u", PoemStatus.FINISHED)
        assert finished.finished_at == finished.status_changed_at
        assert finished.published_at is None

        published = poems.save(poem.id, "Mar", "vers u", PoemStatus.PUBLISHED)
        assert published.published_at is not None
        assert published.finished_at == finished.finished_at

        assert [p.id for p in poems.list()] == [poem.id]
        poems.delete(poem.id)
        assert poems.list() == []


def test_provisional_title_from_first_verse() -> None:
    from motfinal.application.poems import provisional_title

    assert provisional_title("\n  Com un mar de sal,\nsegon vers") == "Com un mar de sal"
    assert provisional_title("   \n") == "Sense títol"
    assert provisional_title("paraula " * 20).endswith("…")


def test_marked_verses_are_saved_and_kept() -> None:
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        poems = ManagePoems(SqlAlchemyPoemRepository(session))
        poem = poems.create("Mar", "a\nb\nc", PoemStatus.IN_PROGRESS, (3, 1, 3))
        assert poem.marks == (1, 3)
        # sense indicar marques, es conserven; amb una llista buida, s'esborren
        assert poems.save(poem.id, "Mar", "a\nb\nc", PoemStatus.IN_PROGRESS).marks == (1, 3)
        assert poems.save(poem.id, "Mar", "a\nb\nc", PoemStatus.IN_PROGRESS, ()).marks == ()


def test_only_the_latest_recitation_is_kept() -> None:
    import pytest

    from motfinal.application.poems import InvalidRecitation, PoemNotFound

    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        poems = ManagePoems(SqlAlchemyPoemRepository(session))
        poem = poems.create("Mar", "a\nb", PoemStatus.IN_PROGRESS)
        assert poem.recited_at is None
        with pytest.raises(InvalidRecitation):
            poems.recite(poem.id, "text/plain", b"x")
        assert poems.recite(poem.id, "audio/webm;codecs=opus", b"u").recited_at is not None
        poems.recite(poem.id, "audio/webm", b"dos")
        assert poems.recitation(poem.id).audio == b"dos"
        assert poems.recitation(poem.id).mime == "audio/webm"
        assert poems.list()[0].recited_at is not None
        # desar el text no esborra el recitat
        assert poems.save(poem.id, "Mar", "a", PoemStatus.FINISHED).recited_at is not None
        poems.forget_recitation(poem.id)
        assert poems.get(poem.id).recited_at is None
        with pytest.raises(PoemNotFound):
            poems.recitation(poem.id)
        poems.recite(poem.id, "audio/webm", b"tres")
        poems.delete(poem.id)
        with pytest.raises(PoemNotFound):
            poems.recite(poem.id, "audio/webm", b"x")


def test_reference_poem_is_linked_and_closed_with_its_poem() -> None:
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        poems = ManagePoems(SqlAlchemyPoemRepository(session))
        poem = poems.create("Meu", "vers meu", PoemStatus.IN_PROGRESS)
        reference = poems.add_reference(poem.id, "", "vers d'un altre\nsegon", "  Joan   Maragall ")
        assert reference.status is PoemStatus.REFERENCE
        assert reference.title == "vers d'un altre" and reference.author == "Joan Maragall"
        assert reference.used_at is not None and reference.used_by_id == poem.id
        assert poems.get(poem.id).reference_id == reference.id

        # una referència no canvia d'estat, i un poema no es torna referència desant-lo
        saved = poems.save(reference.id, "Model", "nou text", PoemStatus.FINISHED)
        assert saved.status is PoemStatus.REFERENCE and saved.body == "nou text"
        kept = poems.save(poem.id, "Meu", "vers meu", PoemStatus.REFERENCE)
        assert kept.status is PoemStatus.IN_PROGRESS
        assert poems.create("x", "", PoemStatus.REFERENCE).status is PoemStatus.IN_PROGRESS

        try:
            poems.add_reference(poem.id, "", "")
            raise AssertionError("només una referència per poema")
        except InvalidReference:
            pass

        # tancar-la treu l'enllaç però la referència es queda al repositori, utilitzada
        poems.remove_reference(poem.id)
        assert poems.get(poem.id).reference_id is None
        kept_ref = poems.reference(reference.id)
        assert kept_ref.used_at is not None and kept_ref.used_by_id == poem.id

        # esborrar una referència desenllaça el poema; esborrar el poema no s'endú la referència
        second = poems.add_reference(poem.id, "Dos", "")
        poems.delete_reference(second.id)
        assert poems.get(poem.id).reference_id is None
        third = poems.add_reference(poem.id, "Tres", "")
        poems.delete(poem.id)
        assert poems.reference(third.id).used_at is not None


def test_reference_pool_offers_each_reference_only_once() -> None:
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        poems = ManagePoems(SqlAlchemyPoemRepository(session))
        model = poems.create_reference("Oda", "Aribau", "vers model")
        assert model.used_at is None
        assert [r.id for r in poems.references()] == [model.id]
        first = poems.create("Un", "", PoemStatus.IN_PROGRESS)
        second = poems.create("Dos", "", PoemStatus.IN_PROGRESS)
        used = poems.use_reference(first.id, model.id)
        assert used.used_by_id == first.id and poems.get(first.id).reference_id == model.id
        poems.remove_reference(first.id)
        try:
            poems.use_reference(second.id, model.id)
            raise AssertionError("una referència utilitzada no es torna a fer servir")
        except InvalidReference:
            pass
        assert poems.use_reference(first.id, model.id).used_by_id == first.id  # el mateix poema sí
        poems.remove_reference(first.id)

        # es pot desmarcar a mà des del repositori, i llavors torna a estar disponible
        freed = poems.update_reference(model.id, "Oda", "B. C. Aribau", "vers model", used=False)
        assert freed.used_at is None and freed.used_by_id is None and freed.author == "B. C. Aribau"
        assert poems.use_reference(second.id, model.id).used_by_id == second.id
        try:
            poems.reference(first.id)
            raise AssertionError("un poema no és una referència")
        except PoemNotFound:
            pass


def test_prose_format_is_saved_and_kept() -> None:
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        poems = ManagePoems(SqlAlchemyPoemRepository(session))
        assert poems.create("", "vers", PoemStatus.IN_PROGRESS).prose is False
        text = poems.create("", "Un paràgraf.", PoemStatus.IN_PROGRESS, (1,), prose=True)
        session.expire_all()
        assert (poems.get(text.id).prose, poems.get(text.id).marks) == (True, (1,))
        # Qui no envia el format (una versió anterior de la pàgina) no el canvia.
        assert poems.save(text.id, "", "Un altre.", PoemStatus.FINISHED).prose is True
        back = poems.save(text.id, "", "Un altre.", PoemStatus.FINISHED, prose=False)
        assert (back.prose, back.marks) == (False, (1,))
