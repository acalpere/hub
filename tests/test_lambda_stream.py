"""La Lambda que respon a trossos, contra una Runtime API de mentida que apunta quan arriba cada tros."""

import asyncio
import json
import socket
import threading
import time

from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from starlette.middleware.sessions import SessionMiddleware

from acalpere.lambda_stream import scope_from_event, serve_one

NEXT = "GET /2018-06-01/runtime/invocation/next"


class FakeRuntimeApi:
    """Dona un esdeveniment i guarda la resposta en brut: [(segon, bytes)]."""

    def __init__(self, event: dict):
        self._event = json.dumps(event).encode()
        self._server = socket.create_server(("127.0.0.1", 0))
        self.host = f"127.0.0.1:{self._server.getsockname()[1]}"
        self.received: list[tuple[float, bytes]] = []
        threading.Thread(target=self._serve, daemon=True).start()

    def _serve(self) -> None:
        for _ in range(2):
            conn, _ = self._server.accept()
            with conn:
                data = conn.recv(65536)
                if data.startswith(NEXT.encode()):
                    conn.sendall(
                        b"HTTP/1.1 200 OK\r\nLambda-Runtime-Aws-Request-Id: r1\r\n"
                        b"Content-Length: %d\r\n\r\n%s" % (len(self._event), self._event)
                    )
                    continue
                self.received.append((time.monotonic(), data))
                chunked = b"chunked" in data
                while chunked and not self._raw().endswith(b"\r\n\r\n"):
                    data = conn.recv(65536)
                    self.received.append((time.monotonic(), data))
                conn.sendall(b"HTTP/1.1 202 Accepted\r\nContent-Length: 0\r\n\r\n")

    def _raw(self) -> bytes:
        raw = b"".join(d for _, d in self.received)
        return raw if b"\r\n0\r\n" in raw else b""

    @property
    def raw(self) -> bytes:
        return b"".join(d for _, d in self.received)


def _event(path: str, body: str = "") -> dict:
    return {
        "version": "2.0",
        "rawPath": path,
        "rawQueryString": "a=1",
        "headers": {"content-type": "application/json", "x-requested-with": "acalpere"},
        "cookies": ["una=1", "altra=2"],
        "requestContext": {"http": {"method": "POST", "sourceIp": "1.2.3.4"}, "domainName": "x"},
        "body": body,
        "isBase64Encoded": False,
    }


def _app() -> FastAPI:
    app = FastAPI()

    @app.middleware("http")
    async def through(request: Request, call_next):  # com el CSRF de l'aplicació
        return await call_next(request)

    app.add_middleware(SessionMiddleware, secret_key="x")

    @app.post("/lent")
    async def slow(request: Request):
        said = (await request.json())["said"]
        request.session["n"] = 1

        def pieces():
            yield f"primer {said} {request.cookies['altra']}".encode()
            time.sleep(0.4)
            yield b"segon"

        return StreamingResponse(pieces(), media_type="application/x-ndjson")

    @app.post("/peta")
    async def broken():
        def pieces():
            yield b"primer"
            raise ValueError("tall")

        return StreamingResponse(pieces())

    return app


def _serve(event: dict) -> FakeRuntimeApi:
    api = FakeRuntimeApi(event)
    loop = asyncio.new_event_loop()
    serve_one(_app(), api.host, loop)
    loop.close()
    return api


def test_pieces_leave_as_soon_as_they_are_written():
    api = _serve(_event("/lent", json.dumps({"said": "hola"})))
    head, _, rest = api.raw.partition(b"\r\n\r\n")
    assert b"/invocation/r1/response" in head
    assert b"Lambda-Runtime-Function-Response-Mode: streaming" in head
    assert b"application/vnd.awslambda.http-integration-response" in head
    prelude = json.loads(rest[rest.index(b"{") : rest.index(b"\0" * 8)])
    assert prelude["statusCode"] == 200
    assert prelude["headers"]["content-type"] == "application/x-ndjson"
    assert len(prelude["cookies"]) == 1 and prelude["cookies"][0].startswith("session=")
    first = next(t for t, d in api.received if b"primer hola 2" in d)
    second = next(t for t, d in api.received if b"segon" in d)
    assert second - first > 0.3  # el primer no ha esperat el segon


def test_a_failure_halfway_is_reported_in_the_trailers():
    api = _serve(_event("/peta"))
    assert b"primer" in api.raw
    assert b"0\r\nLambda-Runtime-Function-Error-Type: " in api.raw


def test_event_body_and_cookies_reach_the_app():
    scope, body = scope_from_event({**_event("/a%20b", "aG9sYQ=="), "isBase64Encoded": True})
    assert body == b"hola" and scope["path"] == "/a b" and scope["query_string"] == b"a=1"
    assert (b"cookie", b"una=1; altra=2") in scope["headers"]
