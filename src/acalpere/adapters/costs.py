"""Costos del compte d'AWS, llegits de Cost Explorer (0,01 $ per consulta)."""

from __future__ import annotations

from collections import defaultdict
from datetime import date, datetime, timedelta

from ..domain.costs import PROJECTS, AccountCosts, Charge, Key, split

# El que no és consum. Es demana a part: barrejat amb el consum, els crèdits el deixen a zero.
NOT_USAGE = ["Credit", "Bundled Discount", "Refund", "Tax"]
# L'etiqueta dels recursos i, per a Bedrock, la del rol que fa la crida.
TAGS = ("Project", "iamPrincipal/Project")


class CostExplorer:
    def __init__(self, client=None):
        self._client = client

    def fetch(self, since: date, now: datetime) -> AccountCosts:
        if self._client is None:
            import boto3
            from botocore.config import Config

            # Cost Explorer només és a us-east-1. API Gateway talla als 30 s.
            self._client = boto3.client(
                "ce",
                region_name="us-east-1",
                config=Config(
                    connect_timeout=3, read_timeout=10, retries={"total_max_attempts": 2}
                ),
            )
        # El final és exclusiu; en UTC, com els mesos d'AWS.
        period = {"Start": since.isoformat(), "End": (now.date() + timedelta(days=1)).isoformat()}
        used = {"Not": {"Dimensions": {"Key": "RECORD_TYPE", "Values": NOT_USAGE}}}
        everything = self._usage(period, used)
        tagged = {
            project: self._usage(period, {"And": [used, _tagged(project)]}) for project in PROJECTS
        }
        charges = self._read(period, ["RECORD_TYPE"])
        return AccountCosts(
            split(everything, tagged),
            tuple(Charge(month, kind, dollars) for (month, kind), dollars in charges.items()),
            now,
        )

    def _usage(self, period: dict, only: dict) -> dict[Key, float]:
        return self._read(period, ["SERVICE", "USAGE_TYPE"], Filter=only)

    def _read(self, period: dict, dimensions: list[str], **query) -> dict:
        costs: dict = defaultdict(float)
        while True:
            page = self._client.get_cost_and_usage(
                TimePeriod=period,
                Granularity="MONTHLY",
                Metrics=["UnblendedCost"],
                GroupBy=[{"Type": "DIMENSION", "Key": d} for d in dimensions],
                **query,
            )
            for result in page["ResultsByTime"]:
                month = date.fromisoformat(result["TimePeriod"]["Start"])
                for group in result["Groups"]:
                    amount = float(group["Metrics"]["UnblendedCost"]["Amount"])
                    costs[(month, *group["Keys"])] += amount
            if not page.get("NextPageToken"):
                return dict(costs)
            query["NextPageToken"] = page["NextPageToken"]


def _tagged(project: str) -> dict:
    return {"Or": [{"Tags": {"Key": tag, "Values": [project]}} for tag in TAGS]}
