from datetime import UTC, date, datetime, timedelta

import pytest

from acalpere.adapters.costs import CostExplorer
from acalpere.adapters.persistence.repos import SqlCostRepository
from acalpere.application.costs import CostService
from acalpere.domain.costs import PROJECTS, months_back, shares, split

DEC = date(2026, 12, 1)
NOW = datetime(2026, 12, 28, 11, tzinfo=UTC)
ZONES = ("Amazon Route 53", "HostedZone")
GEMMA = ("Amazon Bedrock", "EUW1-Gemma-3-12B-input-tokens")


def _page(rows, token=None):
    groups = [{"Keys": list(k), "Metrics": {"UnblendedCost": {"Amount": str(v)}}} for k, v in rows]
    page = {"ResultsByTime": [{"TimePeriod": {"Start": "2026-12-01"}, "Groups": groups}]}
    return {**page, "NextPageToken": token} if token else page


class Aws:
    """Cost Explorer de mentida: 2,50 $ de zones (1 $ d'Acalpere) i 7,25 $ de Gemma sense etiqueta."""

    def __init__(self):
        self.calls = []
        self.down = False

    def get_cost_and_usage(self, **query):
        if self.down:
            raise RuntimeError("AWS no respon")
        self.calls.append(query)
        if query["GroupBy"][0]["Key"] == "RECORD_TYPE":
            return _page([(["Usage"], 9.75), (["Credit"], -9.75)])
        if "And" in query["Filter"]:
            project = query["Filter"]["And"][1]["Or"][0]["Tags"]["Values"][0]
            return _page([(ZONES, 1.0)] if project == "acalpere" else [])
        if "NextPageToken" not in query:
            return _page([(ZONES, 2.5)], token="2")
        return _page([(GEMMA, 7.25)])


@pytest.fixture
def aws(container):
    fake = Aws()
    repo = SqlCostRepository(container.session_factory)
    container.costs = CostService(repo, CostExplorer(fake), lambda: 1.07, lambda: NOW)
    return fake


def test_every_dollar_ends_up_in_one_place(container, aws):
    costs, fresh = container.costs.current()
    assert fresh
    assert {(x.project, x.service, x.deduced): x.dollars for x in costs.lines} == {
        ("acalpere", "Amazon Route 53", False): 1.0,
        ("", "Amazon Route 53", False): 1.5,
        ("arseligendi", "Amazon Bedrock", True): 7.25,
    }
    assert sum(x.dollars for x in costs.charges) == 0
    assert aws.calls[0]["TimePeriod"] == {"Start": "2026-07-01", "End": "2026-12-29"}


def test_what_is_fully_tagged_leaves_no_remainder():
    key = (DEC, *ZONES)
    lines = split({key: 0.3}, {"acalpere": {key: 0.1}, "lafidelfil": {key: 0.2}})
    assert {x.project for x in lines} == {"acalpere", "lafidelfil"}


def test_aws_is_asked_once_a_day(container, aws):
    first, _ = container.costs.current()
    asked = len(aws.calls)
    assert container.costs.current() == (first, True)
    assert len(aws.calls) == asked
    container.costs.current(refresh=True)
    assert len(aws.calls) == 2 * asked
    container.costs._now = lambda: NOW + timedelta(hours=25)
    container.costs.current()
    assert len(aws.calls) == 3 * asked


def test_if_aws_fails_the_last_costs_are_shown(admin, client, container, aws):
    aws.down = True
    assert client.get("/api/v1/costs").status_code == 503
    aws.down = False
    assert client.get("/api/v1/costs").json()["fresh"] is True
    aws.down = True
    shown = client.post("/api/v1/costs/refresh").json()
    assert shown["fresh"] is False and len(shown["lines"]) == 3


def test_months_cross_the_year():
    assert months_back(date(2027, 2, 10), 6) == date(2026, 9, 1)
    assert months_back(DEC, 1) == DEC


def test_the_costs_are_only_for_admins(germa, client):
    assert client.get("/api/v1/costs").status_code == 403
    assert client.post("/api/v1/costs/refresh").status_code == 403


@pytest.mark.parametrize(
    ("service", "usage", "project"),
    [
        ("Amazon SageMaker", "EU-Train:ml.g5.xlarge", "arseligendi"),
        (
            "Claude Sonnet 4.6 (Amazon Bedrock Edition)",
            "EU-MP:EU_InputTokenCount-Units",
            "acalpere",
        ),
        (
            "Claude Sonnet 4.6 (Amazon Bedrock Edition)",
            "EUC1-MP:EUC1_InputTokenCount-Units",
            "lafidelfil",
        ),
        ("AWS Secrets Manager", "EUC1-AWSSecretsManager-Secrets", "lafidelfil"),
        ("Claude Haiku 4.5 (Amazon Bedrock Edition)", "EU-MP:EU_InputTokenCount-Units", ""),
        ("Amazon Simple Storage Service", "EU-EUC1-AWS-Out-Bytes", ""),
        ("Amazon Route 53", "HostedZone", ""),
    ],
)
def test_only_what_has_one_possible_owner_is_deduced(service, usage, project):
    january = date(2027, 1, 1)
    assert shares(january, service, usage) == ({project: 1.0} if project else {})


HAIKU = "Claude Haiku 4.5 (Amazon Bedrock Edition)"


def test_a_shared_month_is_split_as_measured_with_or_without_tags():
    key = (date(2026, 11, 1), HAIKU, "EU-MP:EU_InputTokenCount-Units")

    def totals(tagged):
        lines = split({key: 10.0}, tagged)
        return {p: round(sum(x.dollars for x in lines if x.project == p), 2) for p in PROJECTS}

    expected = {"acalpere": 0.3, "lafidelfil": 0.0, "arseligendi": 9.7}
    assert totals({}) == expected
    assert totals({"acalpere": {key: 0.2}}) == expected  # AWS ja en separa una part


def test_a_change_of_rules_reads_aws_again(container, aws, monkeypatch):
    container.costs.current()
    asked = len(aws.calls)
    monkeypatch.setattr("acalpere.adapters.persistence.repos.RULES", 99)
    container.costs.current()
    assert len(aws.calls) == 2 * asked
