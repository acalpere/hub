"""Dictat: Amazon Transcribe en directe (català, ca-ES).

El reconeixedor dels navegadors entén malament el català parlat a velocitat normal. Aquí només es
signa l'enllaç del WebSocket de Transcribe amb el rol de la Lambda: el navegador hi envia la veu
directament (PCM de 16 bits) i en rep el text mentre es parla, sense passar per la Lambda (30 s).
"""

from __future__ import annotations

import logging
from urllib.parse import urlencode

from ..domain.errors import Unavailable

log = logging.getLogger(__name__)

EXPIRES = 300  # segons per obrir la connexió; un cop oberta, dura tant com el dictat


class TranscribeStreaming:
    def __init__(self, region: str, credentials=None):
        self._region = region
        self._credentials = credentials

    def _creds(self):
        if self._credentials is None:
            import boto3

            creds = boto3.Session().get_credentials()
            if creds is None:
                raise Unavailable("El dictat de qualitat no està configurat aquí.")
            return creds.get_frozen_credentials()
        return self._credentials

    def stream_url(self, language: str, sample_rate: int) -> str:
        try:
            from botocore.auth import SigV4QueryAuth
            from botocore.awsrequest import AWSRequest

            creds = self._creds()
            host = f"transcribestreaming.{self._region}.amazonaws.com:8443"
            query = urlencode(
                {
                    "language-code": language,
                    "media-encoding": "pcm",
                    "sample-rate": str(sample_rate),
                }
            )
            request = AWSRequest(
                method="GET", url=f"https://{host}/stream-transcription-websocket?{query}"
            )
            SigV4QueryAuth(creds, "transcribe", self._region, expires=EXPIRES).add_auth(request)
            return "wss://" + request.url.removeprefix("https://")
        except Unavailable:
            raise
        except Exception:
            log.exception("No s'ha pogut signar l'enllaç de Transcribe")
            raise Unavailable("El dictat de qualitat no està disponible ara mateix.") from None
