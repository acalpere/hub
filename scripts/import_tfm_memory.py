#!/usr/bin/env python3
"""Importa una memòria ODT del TFM com a coneixement navegable i consultable.

Ús:
    python scripts/import_tfm_memory.py /camí/a/Memòria_TFM.odt

Cal tenir pandoc instal·lat. El document original no es copia al repositori: només
se'n desa el text net, dividit per apartats, tant per a l'API com per al frontend.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import unicodedata
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "src" / "acalpere" / "tfm" / "knowledge.json"
FRONTEND = ROOT / "frontend" / "src" / "tfm" / "knowledge.json"


def slug(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")[:90] or "apartat"


def clean_inline(text: str) -> str:
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"!\[[^]]*]\([^)]*\)", "", text)
    text = re.sub(r"\[([^]]+)]\(([^)]+)\)", r"\1 (\2)", text)
    text = text.replace(" ", " ")
    return re.sub(r"[ \t]+", " ", text).strip()


def clean_body(lines: list[str]) -> str:
    raw_out: list[str] = []
    for raw in lines:
        if "<img" in raw or raw.lstrip().startswith("style="):
            continue
        line = clean_inline(raw)
        if not line or line == ">":
            if raw_out and raw_out[-1]:
                raw_out.append("")
            continue
        if re.fullmatch(r"\|?\s*:?-{2,}.*", line):
            continue
        if line.startswith("|") and line.endswith("|"):
            cells = [c.strip() for c in line.strip("|").split("|") if c.strip()]
            if not cells:
                continue
            if cells and not all(re.fullmatch(r":?-+:?", c) for c in cells):
                line = "- " + " · ".join(cells)
        if line.startswith("> "):
            line = line[2:].strip()
        raw_out.append(line)
    out: list[str] = []
    paragraph: list[str] = []

    def flush() -> None:
        if paragraph:
            out.append(" ".join(paragraph))
            paragraph.clear()

    for line in raw_out:
        if not line:
            flush()
            if out and out[-1]:
                out.append("")
        elif re.match(r"^(?:[-*] |\d+[.)] )", line):
            flush()
            out.append(line)
        else:
            paragraph.append(line)
    flush()
    while out and not out[-1]:
        out.pop()
    return "\n".join(out)


def parse(markdown: str) -> list[dict[str, object]]:
    sections: list[dict[str, object]] = []
    current: dict[str, object] | None = None
    parents: dict[int, str] = {}
    used: set[str] = set()
    for raw in markdown.splitlines():
        match = re.match(r"^(#{1,4})\s+(.+)$", raw)
        if match:
            if current is not None:
                current["text"] = clean_body(current.pop("_lines"))  # type: ignore[arg-type]
                sections.append(current)
            level = len(match.group(1))
            title = clean_inline(match.group(2)).replace("**", "")
            base = slug(title)
            key = base
            n = 2
            while key in used:
                key = f"{base}-{n}"
                n += 1
            used.add(key)
            parent = next((parents[n] for n in range(level - 1, 0, -1) if n in parents), None)
            parents[level] = key
            for deeper in [n for n in parents if n > level]:
                del parents[deeper]
            current = {"slug": key, "title": title, "level": level, "parent": parent, "_lines": []}
        elif current is not None:
            current["_lines"].append(raw)  # type: ignore[union-attr]
    if current is not None:
        current["text"] = clean_body(current.pop("_lines"))  # type: ignore[arg-type]
        sections.append(current)
    return sections


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Ús: python scripts/import_tfm_memory.py /camí/a/Memòria_TFM.odt")
    source = Path(sys.argv[1]).expanduser().resolve()
    if not source.is_file():
        raise SystemExit(f"No existeix: {source}")
    result = subprocess.run(
        ["pandoc", str(source), "-t", "gfm"],
        check=True,
        capture_output=True,
        text=True,
    )
    sections = parse(result.stdout)
    stat = source.stat()
    data = {
        "title": "TFM · Arseligendi",
        "subtitle": "Extracció de requisits i recomanació semàntica de concursos literaris",
        "source": source.name,
        "source_updated_at": datetime.fromtimestamp(stat.st_mtime, UTC).isoformat(),
        "imported_at": datetime.now(UTC).isoformat(),
        "sections": sections,
    }
    encoded = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    for destination in (BACKEND, FRONTEND):
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(encoded, encoding="utf-8")
    print(f"Importats {len(sections)} apartats de {source.name}")


if __name__ == "__main__":
    main()
