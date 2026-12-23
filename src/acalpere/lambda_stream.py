"""Punt d'entrada de la Lambda que respon a trossos (URL de funció en mode RESPONSE_STREAM).

El Python gestionat de Lambda només sap retornar respostes senceres. Aquí es parla directament amb
la Runtime API, com ho faria un entorn propi: `scripts/lambda_stream_bootstrap` (engegat amb
AWS_LAMBDA_EXEC_WRAPPER) executa aquest mòdul en lloc de l'entorn habitual. L'aplicació és la
mateixa que la de `lambda_handler`.
"""

from __future__ import annotations

import asyncio
import base64
import http.client
import json
import logging
import os
from urllib.parse import unquote

log = logging.getLogger(__name__)

API = "/2018-06-01/runtime"
JSON_TYPE = "application/vnd.aws.lambda.error+json"


def scope_from_event(event: dict) -> tuple[dict, bytes]:
    """Petició d'una URL de funció (format 2.0) com a `scope` d'ASGI, amb el cos a part."""
    http_info = event["requestContext"]["http"]
    raw_path = event.get("rawPath") or "/"
    headers = [(k.lower().encode(), v.encode()) for k, v in (event.get("headers") or {}).items()]
    if event.get("cookies"):
        headers = [(k, v) for k, v in headers if k != b"cookie"]
        headers.append((b"cookie", "; ".join(event["cookies"]).encode()))
    body = event.get("body") or ""
    raw = base64.b64decode(body) if event.get("isBase64Encoded") else body.encode()
    scope = {
        "type": "http",
        "asgi": {"version": "3.0", "spec_version": "2.3"},
        "http_version": "1.1",
        "method": http_info["method"],
        "scheme": "https",
        "path": unquote(raw_path),
        "raw_path": raw_path.encode(),
        "root_path": "",
        "query_string": (event.get("rawQueryString") or "").encode(),
        "headers": headers,
        "client": (http_info.get("sourceIp", ""), 0),
        "server": (event["requestContext"].get("domainName", "localhost"), 443),
    }
    return scope, raw


class StreamedResponse:
    """La resposta cap a Lambda: s'obre amb les capçaleres i cada tros surt de seguida."""

    def __init__(self, host: str, request_id: str, extra: dict[str, str]):
        self._conn = http.client.HTTPConnection(host)
        self._path = f"{API}/invocation/{request_id}/response"
        self._extra = extra
        self.started = False

    def start(self, status: int, headers: list[tuple[bytes, bytes]]) -> None:
        c = self._conn
        c.putrequest("POST", self._path)
        c.putheader("Content-Type", "application/vnd.awslambda.http-integration-response")
        c.putheader("Lambda-Runtime-Function-Response-Mode", "streaming")
        c.putheader("Transfer-Encoding", "chunked")
        c.putheader(
            "Trailer", "Lambda-Runtime-Function-Error-Type, Lambda-Runtime-Function-Error-Body"
        )
        for name, value in self._extra.items():
            c.putheader(name, value)
        c.endheaders()
        self.started = True
        plain = [(k.decode().lower(), v.decode()) for k, v in headers]
        prelude = {
            "statusCode": status,
            "headers": {k: v for k, v in plain if k != "set-cookie"},
            "cookies": [v for k, v in plain if k == "set-cookie"],
        }
        self.write(json.dumps(prelude).encode() + b"\0" * 8)

    def write(self, data: bytes) -> None:
        if data:  # un tros buit voldria dir que la resposta s'ha acabat
            self._conn.send(b"%x\r\n%s\r\n" % (len(data), data))

    def end(self, error: Exception | None = None) -> None:
        trailers = b""
        if error is not None:
            detail = {"errorType": type(error).__name__, "errorMessage": str(error)}
            encoded = base64.b64encode(json.dumps(detail).encode())
            trailers = (
                b"Lambda-Runtime-Function-Error-Type: %s\r\n"
                b"Lambda-Runtime-Function-Error-Body: %s\r\n"
            ) % (type(error).__name__.encode(), encoded)
        self._conn.send(b"0\r\n" + trailers + b"\r\n")
        self._conn.getresponse().read()
        self._conn.close()


async def respond(app, event: dict, out: StreamedResponse) -> None:
    scope, body = scope_from_event(event)
    sent_body = False

    async def receive() -> dict:
        nonlocal sent_body
        if not sent_body:
            sent_body = True
            return {"type": "http.request", "body": body, "more_body": False}
        await asyncio.Event().wait()  # Lambda no avisa si el navegador marxa: s'acaba la resposta
        raise AssertionError("inabastable")

    async def send(message: dict) -> None:
        if message["type"] == "http.response.start":
            out.start(message["status"], list(message.get("headers", [])))
        elif message["type"] == "http.response.body":
            out.write(message.get("body", b""))

    await app(scope, receive, send)


def _post_error(host: str, path: str, error: Exception) -> None:
    conn = http.client.HTTPConnection(host)
    detail = {"errorType": type(error).__name__, "errorMessage": str(error)}
    conn.request("POST", path, json.dumps(detail).encode(), {"Content-Type": JSON_TYPE})
    conn.getresponse().read()
    conn.close()


def serve_one(app, host: str, loop: asyncio.AbstractEventLoop) -> None:
    conn = http.client.HTTPConnection(host)  # sense límit de temps: aquí la Lambda es congela
    conn.request("GET", f"{API}/invocation/next")
    res = conn.getresponse()
    request_id = res.headers["Lambda-Runtime-Aws-Request-Id"]
    invocation = res.headers.get("Lambda-Runtime-Invocation-Id")
    event = json.loads(res.read())
    conn.close()
    out = StreamedResponse(
        host, request_id, {"Lambda-Runtime-Invocation-Id": invocation} if invocation else {}
    )
    try:
        loop.run_until_complete(respond(app, event, out))
    except Exception as exc:  # una petició que falla no ha d'aturar la Lambda
        log.exception("La petició ha fallat")
        if out.started:
            out.end(exc)
        else:
            _post_error(host, f"{API}/invocation/{request_id}/error", exc)
        return
    out.end()


def main() -> None:
    host = os.environ["AWS_LAMBDA_RUNTIME_API"]
    try:
        from .adapters.web.app import create_app

        app = create_app()
    except Exception as exc:
        _post_error(host, f"{API}/init/error", exc)
        raise
    loop = asyncio.new_event_loop()
    while True:
        serve_one(app, host, loop)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    main()
