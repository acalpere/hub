"""Dades de fora per saber la despesa: el canvi del dòlar (BCE) i l'ús que ja constava a AWS."""

from __future__ import annotations

import logging
import re
import time
import urllib.request
from collections.abc import Callable
from datetime import UTC, date, datetime, timedelta

from ..domain.spending import Usage, voice_dollars
from ..domain.tutor_models import MODELS

log = logging.getLogger(__name__)

ECB_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml"
FALLBACK_RATE = 1.07  # dòlars per euro, si el BCE no respon (24-12-2026: 1,0695)
KEEP = 12 * 3600  # el BCE publica un canvi cada dia feiner
RETRY = 600


def _download() -> str:
    with urllib.request.urlopen(ECB_URL, timeout=3) as res:  # noqa: S310 (URL fixa, https)
        return res.read().decode()


class EcbRate:
    """Dòlars per euro segons el Banc Central Europeu."""

    def __init__(self, download: Callable[[], str] = _download):
        self._download = download
        self._rate = FALLBACK_RATE
        self._until = 0.0

    def __call__(self) -> float:
        if time.monotonic() >= self._until:
            try:
                found = re.search(r"currency=['\"]USD['\"]\s+rate=['\"]([\d.]+)", self._download())
                self._rate = float(found[1])
                self._until = time.monotonic() + KEEP
            except Exception:
                log.warning("No s'ha pogut llegir el canvi del BCE", exc_info=True)
                self._until = time.monotonic() + RETRY
        return self._rate


class CloudWatchUsage:
    """Dòlars gastats en models Claude i veu des d'un dia, a partir dels comptadors d'AWS."""

    TOKENS = {
        "tokens_in": "InputTokenCount",
        "tokens_out": "OutputTokenCount",
        "cache_read": "CacheReadInputTokenCount",
        "cache_write": "CacheWriteInputTokenCount",
    }

    def __init__(self, region: str, client=None):
        self._region = region
        self._client = client

    def __call__(self, since: date) -> float | None:
        try:
            return self._dollars(since)
        except Exception:  # sense permís o sense connexió: es dirà des de quan es compta
            log.exception("No s'ha pogut llegir l'ús anterior a CloudWatch")
            return None

    def _dollars(self, since: date) -> float:
        if self._client is None:
            import boto3

            self._client = boto3.client("cloudwatch", region_name=self._region)
        queries = [
            self._query("veu", "AWS/Polly", "RequestCharacters", "Operation", "SynthesizeSpeech")
        ]
        for i, model in enumerate(MODELS):
            for field, metric in self.TOKENS.items():
                queries.append(
                    self._query(f"m{i}_{field}", "AWS/Bedrock", metric, "ModelId", model.bedrock_id)
                )
        start = datetime(since.year, since.month, since.day, tzinfo=UTC)
        sums = dict.fromkeys((q["Id"] for q in queries), 0.0)
        extra: dict = {}
        while True:
            page = self._client.get_metric_data(
                MetricDataQueries=queries,
                StartTime=start,
                EndTime=datetime.now(UTC) + timedelta(minutes=1),
                **extra,
            )
            for result in page["MetricDataResults"]:
                sums[result["Id"]] += sum(result["Values"])
            if not page.get("NextToken"):
                break
            extra = {"NextToken": page["NextToken"]}
        return voice_dollars(int(sums["veu"])) + sum(
            Usage(**{f: int(sums[f"m{i}_{f}"]) for f in self.TOKENS}).dollars(model)
            for i, model in enumerate(MODELS)
        )

    @staticmethod
    def _query(key: str, namespace: str, metric: str, dimension: str, value: str) -> dict:
        return {
            "Id": key,
            "MetricStat": {
                "Metric": {
                    "Namespace": namespace,
                    "MetricName": metric,
                    "Dimensions": [{"Name": dimension, "Value": value}],
                },
                "Period": 86400,
                "Stat": "Sum",
            },
        }
