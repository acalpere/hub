"""Afegeix a dades-base.json la memòria nova, llegida de l'ODT en local. Ús: python fes_dades.py <codi> <odt> <dades.json>"""
import json, re, subprocess, sys, tempfile
from pathlib import Path
root = Path(sys.argv[1]).resolve(); sys.path.insert(0, str(root / "scripts"))
from import_tfm_memory import parse
with tempfile.TemporaryDirectory() as media:
    text = subprocess.run(["pandoc", str(Path(sys.argv[2]).resolve()), "-t", "gfm", f"--extract-media={media}"], check=True, capture_output=True, text=True, cwd=media).stdout
text = re.sub(r'<img(?:\s|>)+src="([^"]+)"(?:[^/]|/(?!>))*?/>', r"![](\1)", text, flags=re.S)
figures = []; sections = parse(text, figures); seen = {}
for f in figures:
    seen.setdefault(f["id"], {"id": f["id"], "caption": f["caption"], "section": f["section"], "file": f"figura-{f['id'].replace('.', '-')}.png"})
data = json.loads((root / "prova/dades-base.json").read_text())
data["new"] = {"sections": sections, "figures": list(seen.values())}
Path(sys.argv[3]).write_text(json.dumps(data, ensure_ascii=False)); print(len(sections), "apartats,", len(seen), "figures")
