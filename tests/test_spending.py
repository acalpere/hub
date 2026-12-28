from datetime import date

import pytest
from test_tutor_models import ARGS, OPEN, TEXT, ClosedBedrock, _tutor

from acalpere.adapters.persistence.repos import SqlSpendingRepository
from acalpere.adapters.spending import FALLBACK_RATE, CloudWatchUsage, EcbRate
from acalpere.application.spending import SpendingService
from acalpere.application.tutor import TutorService
from acalpere.domain.ports import Library
from acalpere.domain.spending import Usage, billing_period
from acalpere.domain.tutor_models import BY_KEY

SONNET = BY_KEY["sonnet-4-6"]  # 3,30 $ i 16,50 $ per milió
CHRISTMAS = date(2026, 12, 25)


def _service(container, earlier=lambda _: None, today=CHRISTMAS):
    return SpendingService(
        SqlSpendingRepository(container.session_factory), lambda: 1.21, earlier, lambda: today
    )  # amb aquest canvi, un dòlar amb IVA és un euro


def _billed(events, tokens_in, tokens_out):
    start = {
        "type": "message_start",
        "message": {"usage": {"input_tokens": tokens_in, "output_tokens": 1}},
    }
    *middle, delta, stop = events
    return [start, *middle, {**delta, "usage": {"output_tokens": tokens_out}}, stop]


def test_the_period_is_the_calendar_month():
    assert billing_period(date(2028, 2, 10)) == (date(2028, 2, 1), date(2028, 2, 29))


def test_every_call_is_charged_to_the_model_that_answers(container):
    service = _service(container)
    tutor = _tutor(ClosedBedrock(_billed(OPEN, 100_000, 1000), _billed(TEXT, 200_000, 2000)))
    tutor.on_usage = service.answered
    tutor.answer(*ARGS, library=Library("d", lambda _: "x"))
    spent = service.current()
    assert spent.euros == pytest.approx(0.3 * SONNET.price_in + 0.003 * SONNET.price_out)
    assert (spent.since, spent.until, spent.complete) == (CHRISTMAS, date(2026, 12, 31), False)


def test_the_price_of_a_question_is_the_average_of_the_chat(container):
    service = _service(container)
    assert service.current().per_question is None
    tutor = _tutor(
        ClosedBedrock(
            _billed(OPEN, 100_000, 0),
            _billed(TEXT, 200_000, 0),
            _billed(TEXT, 100_000, 0),
            _billed(TEXT, 900_000, 0),
        )
    )
    tutor.on_usage = service.answered
    list(tutor.stream(*ARGS, library=Library("d", lambda _: "x")))  # una consulta, dues crides
    list(tutor.stream(*ARGS))
    tutor.answer(*ARGS)  # un test o una fitxa no és una consulta
    assert service.current("opus-5-6").per_question == pytest.approx(0.2 * SONNET.price_in)
    assert service.current().questions == 2
    assert service.current().questions_since == CHRISTMAS
    january = _service(container, today=date(2027, 1, 2)).current()
    assert (january.questions, january.questions_since) == (0, date(2027, 1, 1))
    assert january.per_question is not None  # la mitjana és dels últims 30 dies
    opus = BY_KEY["opus-5-6"]
    service.answered(opus, Usage(tokens_in=10_000), 0)  # AWS ja l'ha obert
    assert service.current("opus-5-6").per_question == pytest.approx(0.01 * opus.price_in)


def test_an_interrupted_answer_is_charged_too(container):
    seen = []
    tutor = _tutor(ClosedBedrock(_billed(TEXT, 100, 50)), "haiku-4-5")
    tutor.on_usage = lambda model, usage, turn: seen.append((model.key, usage, turn))
    pieces = tutor.stream(*ARGS)
    next(pieces)
    pieces.close()
    assert seen == [("haiku-4-5", Usage(100, 1), 0)]


def test_cached_tokens_have_their_own_price():
    usage = Usage(tokens_in=0, tokens_out=0, cache_read=1_000_000, cache_write=1_000_000)
    assert usage.dollars(SONNET) == pytest.approx(3.30 * 1.35)


def test_what_was_spent_before_counting_is_added_once(container):
    asked = []

    def earlier(since):
        asked.append(since)
        return 5.0

    service = _service(container, earlier)
    service.answered(SONNET, Usage(tokens_in=1_000_000))  # 3,30 $, que AWS també compta
    assert service.current().euros == pytest.approx(5.0)
    service.answered(SONNET, Usage(tokens_in=1_000_000))
    spent = service.current()
    assert spent.euros == pytest.approx(8.3)
    assert spent.complete and spent.since == date(2026, 12, 1)
    assert asked == [date(2026, 12, 1)]


def test_a_new_month_starts_from_zero_and_is_complete(container):
    _service(container).read_aloud(1_000_000)
    assert _service(container).current().euros == pytest.approx(16)
    january = _service(container, today=date(2027, 1, 2)).current()
    assert (january.euros, january.complete, january.until) == (0, True, date(2027, 1, 31))


def test_a_failure_while_counting_does_not_break_the_answer():
    SpendingService(object(), lambda: 1).answered(SONNET, Usage(tokens_in=10))


def test_reading_aloud_is_counted(container):
    class Speaker:
        def synthesize(self, text, language):
            return b"mp3"

    container.speech._speaker = Speaker()
    seen = []
    container.speech.on_read = seen.append
    assert container.speech.read("Hola  món") == b"mp3"
    assert seen == [8]


def test_the_exchange_rate_comes_from_the_ecb_once():
    pages = ["<Cube currency='JPY' rate='170.1'/><Cube currency='USD' rate='1.0695'/>"]
    rate = EcbRate(pages.pop)
    assert rate() == rate() == 1.0695
    assert EcbRate([].pop)() == FALLBACK_RATE


def test_earlier_usage_is_read_from_cloudwatch():
    class CloudWatch:
        def get_metric_data(self, MetricDataQueries, NextToken=None, **_):
            if NextToken is None:
                return {"MetricDataResults": [{"Id": "veu", "Values": [500_000]}], "NextToken": "2"}
            query = next(
                q for q in MetricDataQueries
                if q["MetricStat"]["Metric"]["MetricName"] == "OutputTokenCount"
                and q["MetricStat"]["Metric"]["Dimensions"][0]["Value"] == SONNET.bedrock_id
            )  # fmt: skip
            return {"MetricDataResults": [{"Id": query["Id"], "Values": [600_000, 400_000]}]}

    assert CloudWatchUsage("eu-west-1", CloudWatch())(CHRISTMAS) == pytest.approx(8 + 16.5)
    assert CloudWatchUsage("eu-west-1", object())(CHRISTMAS) is None


def test_the_spending_is_only_for_admins(germa, client):
    assert client.get("/api/v1/study/spending").status_code == 403


def test_the_spending_reaches_the_assistant(admin, client, container):
    container.spending._rate = lambda: 1.21
    container.spending.read_aloud(125_000)
    r = client.get("/api/v1/study/spending").json()
    assert r["euros"] == pytest.approx(2)
    assert r["parts"] == pytest.approx({"chat": 0, "generated": 0, "voice": 2, "before": 0})
    assert {"since", "until", "complete", "questions", "questions_since", "per_question"} < set(r)


def test_the_assistants_show_the_spending_only_if_it_is_switched_on(admin, client, container):
    container.spending._rate = lambda: 1.21
    url = "/api/v1/study/spending"
    assert client.get(url).json()["shown"] is False
    assert client.put(f"{url}/shown", json={"enabled": True}).status_code == 204
    assert container.tutor_models.current().key == "opus-5-6"  # no tria cap model
    client.put("/api/v1/study/model", json={"model": "sonnet-4-6"})
    assert client.get(url).json()["shown"] is True  # canviar de model no l'apaga
    client.put(f"{url}/shown", json={"enabled": False})
    assert client.get(url).json()["shown"] is False
    assert container.tutor_models.current().key == "sonnet-4-6"


def test_a_question_answered_whole_is_a_question_too(container):
    service = _service(container)
    tutor = _tutor(ClosedBedrock(_billed(TEXT, 1000, 0), _billed(TEXT, 1000, 0)))
    tutor.on_usage = service.answered
    TutorService(tutor).ask("S3", "", "Què és?", [])  # quan la resposta no pot arribar a trossos
    TutorService(tutor).explain("S3", "basic")
    spent = service.current()
    assert spent.questions == 1
    assert spent.parts.chat == pytest.approx(spent.parts.generated)
