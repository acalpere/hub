"""Torna a aplicar, sense model ni cost, les respostes ja obtingudes amb el filtre nou.
Ús: python repeteix.py <codi> <dades.json> <sortida.json d'abans>"""
import json, sys
from pathlib import Path
root = Path(sys.argv[1]); sys.path[:0] = [str(root / "src"), str(root / "poemes/src")]
from acalpere.application.tfm_memory import TfmMemoryService
from acalpere.domain.tfm import MemoryVersion
data = json.loads(Path(sys.argv[2]).read_text()); replies = json.loads(Path(sys.argv[3]).read_text())["adaptacio"]["respostes"]
class Repo:
    def latest(self): return None
    def get(self, i): return MemoryVersion(1, "v8.4", None, data={**data["new"], "based_on": None})
class Model:
    def review(self, document, prompt): return self.reply
model = Model(); service = TfmMemoryService(Repo(), model); seen = set()
parts = {f"decisions/{g['title']}": g["items"] for g in data["decisions"]} | {"concepts": data["concepts"], "architectures": data["architectures"], "glossary": service.glossary_items()}
SIZE = {"decisions": 12, "concepts": 10, "architectures": 5, "glossary": 20}
for reply in replies:  # no se sap de quin tros és cada resposta: es prova a tots, i només casa on hi ha el text «fals»
    model.reply = reply
    for part, items in parts.items():
        size = SIZE[part.split("/")[0]]
        for at in range(0, len(items), size):
            piece = items[at:at + size]
            try: result = service.review(1, part, piece)["items"]
            except Exception as e: print("ERROR", e, reply[:200]); continue
            for a, b in zip(piece, result):
                for k in a:
                    if a[k] != b[k] and (part, str(b[k])) not in seen:
                        seen.add((part, str(b[k]))); print(f"\n[{part}] {a.get('q') or a.get('term') or a.get('name')}\n  ABANS:   {a[k]}\n  DESPRÉS: {b[k]}")
print("\ncanvis acceptats:", len(seen))
