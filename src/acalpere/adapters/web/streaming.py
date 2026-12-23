"""Respostes del tutor a trossos: una línia JSON per tros, perquè es vegin mentre s'escriuen."""

from __future__ import annotations

import json
from collections.abc import Iterator

from fastapi.responses import StreamingResponse

from ...domain.errors import Unavailable


def _line(data: dict) -> bytes:
    return json.dumps(data, ensure_ascii=False).encode() + b"\n"


def stream_answer(chunks: Iterator[str]) -> StreamingResponse:
    """`{"t": tros}` per tros i `{"done": true}` al final; sense aquest final, s'ha tallat."""
    # El primer tros s'espera aquí: si el model falla d'entrada, encara es pot respondre amb un 503.
    first = next(chunks, "")

    def lines() -> Iterator[bytes]:
        yield _line({"t": first})
        try:
            for chunk in chunks:
                yield _line({"t": chunk})
        except Unavailable as exc:
            yield _line({"error": str(exc)})
            return
        yield _line({"done": True})

    return StreamingResponse(
        lines(),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )
