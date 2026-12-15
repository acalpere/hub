#!/usr/bin/env python3
"""Importa una memòria ODT del TFM com a coneixement navegable i consultable.

Ús:
    python scripts/import_tfm_memory.py /camí/a/Memòria_TFM.odt

Cal tenir pandoc instal·lat. El document original no es copia al repositori: només
se'n desa el text net, dividit per apartats, tant per a l'API com per al frontend, i les figures
numerades («Figura 5.3: …») en PNG: el frontend les mostra i el tutor les pot «veure».
"""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "src" / "acalpere" / "tfm" / "knowledge.json"
FRONTEND = ROOT / "frontend" / "src" / "tfm" / "knowledge.json"
FIG_BACKEND = ROOT / "src" / "acalpere" / "tfm" / "figures"
FIG_FRONTEND = ROOT / "frontend" / "public" / "tfm" / "figures"
FIG_MAX_WIDTH = 1400
IMAGE = re.compile(r'^(?:!\[[^\]]*\]\(([^)\s]+)\)|<img src="([^"]+)")')
CAPTION = re.compile(r"^Figura\s+(\d+\.\d+)\s*[:.]\s*(.*)$")


def slug(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")[:90] or "apartat"


def clean_inline(text: str) -> str:
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"!\[[^]]*]\([^)]*\)", "", text)
    text = re.sub(r"\[([^]]+)]\(([^)]+)\)", r"\1 (\2)", text)
    text = text.replace(" ", " ")
    text = re.sub(r"\\([][])", r"\1", text)  # pandoc escapa els claudàtors: \[−0,137, −0,048\]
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


def parse(
    markdown: str, figures: list[dict[str, str]] | None = None
) -> list[dict[str, object]]:
    """Apartats de la memòria. Amb `figures`, s'hi afegeixen les imatges amb peu «Figura N.M»."""
    sections: list[dict[str, object]] = []
    current: dict[str, object] | None = None
    parents: dict[int, str] = {}
    used: set[str] = set()
    image: str | None = None  # imatge que espera el seu peu
    caption: list[str] | None = None  # línies del peu que s'està llegint
    figure: dict[str, str] | None = None
    for raw in markdown.splitlines():
        if figures is not None:
            stripped = raw.strip().lstrip(">").strip()  # també dins de cites («> …»)
            if caption is not None and figure is not None:
                if stripped:
                    caption.append(stripped)
                    figure["caption"] = clean_inline(" ".join(caption))
                    continue_reading = True
                else:
                    caption = figure = None
                    continue_reading = False
                if continue_reading:
                    if current is not None:
                        current["_lines"].append(raw)  # type: ignore[union-attr]
                    continue
            found = IMAGE.match(stripped)
            if found:
                image = found.group(1) or found.group(2)
                continue
            if image and stripped.startswith(("style=", "/>")):
                continue  # resta de l'etiqueta <img> de pandoc
            if image and stripped:
                match = CAPTION.match(clean_inline(stripped))
                if match:
                    figure = {
                        "id": match.group(1),
                        "caption": clean_inline(stripped),
                        "section": str(current["slug"]) if current else "",
                        "_image": image,
                    }
                    figures.append(figure)
                    caption = [stripped]
                image = None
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


def save_figures(figures: list[dict[str, str]], media: Path) -> list[dict[str, str]]:
    """Desa cada figura en PNG (com a molt FIG_MAX_WIDTH d'amplada) per al backend i el frontend."""
    try:
        from PIL import Image
    except ImportError:  # sense Pillow es copien tal com són
        Image = None  # noqa: N806
    for folder in (FIG_BACKEND, FIG_FRONTEND):
        if folder.exists():
            for old in folder.glob("figura-*.png"):
                old.unlink()
        folder.mkdir(parents=True, exist_ok=True)
    saved: list[dict[str, str]] = []
    seen: set[str] = set()
    for figure in figures:
        image = Path(figure.pop("_image"))
        if not image.is_absolute():
            image = media / image
        if figure["id"] in seen or not image.is_file():
            continue
        seen.add(figure["id"])
        name = f"figura-{figure['id'].replace('.', '-')}.png"
        target = FIG_BACKEND / name
        if Image is not None:
            with Image.open(image) as picture:
                picture = picture.convert("RGBA" if picture.mode in ("RGBA", "LA", "P") else "RGB")
                if picture.width > FIG_MAX_WIDTH:
                    height = round(picture.height * FIG_MAX_WIDTH / picture.width)
                    picture = picture.resize((FIG_MAX_WIDTH, height), Image.LANCZOS)
                picture.save(target, "PNG", optimize=True)
        else:
            shutil.copyfile(image, target)
        shutil.copyfile(target, FIG_FRONTEND / name)
        saved.append({**figure, "file": name})
    return saved


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Ús: python scripts/import_tfm_memory.py /camí/a/Memòria_TFM.odt")
    source = Path(sys.argv[1]).expanduser().resolve()
    if not source.is_file():
        raise SystemExit(f"No existeix: {source}")
    media = Path(tempfile.mkdtemp(prefix="tfm-media-"))
    try:
        result = subprocess.run(
            ["pandoc", str(source), "-t", "gfm", f"--extract-media={media}"],
            check=True,
            capture_output=True,
            text=True,
            cwd=media,
        )
        # pandoc parteix <img …> en línies (també dins de cites, amb «> »): es torna ![](…).
        markdown = re.sub(
            r'<img(?:\s|>)+src="([^"]+)"(?:[^/]|/(?!>))*?/>', r"![](\1)", result.stdout, flags=re.S
        )
        figures: list[dict[str, str]] = []
        sections = parse(markdown, figures)
        figures = save_figures(figures, media)
    finally:
        shutil.rmtree(media, ignore_errors=True)
    stat = source.stat()
    data = {
        "title": "TFM · Arseligendi",
        "subtitle": "Extracció de requisits i recomanació semàntica de concursos literaris",
        "source": source.name,
        "source_updated_at": datetime.fromtimestamp(stat.st_mtime, UTC).isoformat(),
        "imported_at": datetime.now(UTC).isoformat(),
        "sections": sections,
        "figures": figures,
    }
    encoded = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    for destination in (BACKEND, FRONTEND):
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(encoded, encoding="utf-8")
    print(f"Importats {len(sections)} apartats i {len(figures)} figures de {source.name}")


if __name__ == "__main__":
    main()
