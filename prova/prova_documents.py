"""Prova real de l'adaptació a una memòria nova i dels documents afegits.
Ús: python prova_documents.py <carpeta del codi> <dades.json> <sortida.json>   (no escriu enlloc més)"""
import dataclasses, itertools, json, re, sys, time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path
root = Path(sys.argv[1]); sys.path[:0] = [str(root / "src"), str(root / "poemes/src")]
from acalpere.adapters.tutor import BedrockTutor
from acalpere.application.study_library import DocumentedTutor, StudyLibrary
from acalpere.application.tfm_memory import TfmMemoryService
from acalpere.application.tfm_tutor import TfmTutorService
from acalpere.application.tutor import TutorService
from acalpere.domain.tutor_models import BY_KEY, REVIEW_MODEL
data = json.loads(Path(sys.argv[2]).read_text())
usage = []
class Measured(BedrockTutor):
    def _events(self, model, body):
        u = {"model": model.key}
        for e in super()._events(model, body):
            if e["type"] == "message_start": u |= {k: v for k, v in e["message"]["usage"].items() if isinstance(v, int)}
            if e["type"] == "message_delta": u |= {"output_tokens": e["usage"]["output_tokens"], "stop": e["delta"].get("stop_reason")}
            yield e
        usage.append(u)
class Memory:
    def __init__(self): self.rows, self.parts, self.active = {}, {}, None
    def add(self, v): v = dataclasses.replace(v, id=1); self.rows[1] = v; return v
    def get(self, i): return self.rows.get(i)
    def list(self): return list(self.rows.values())
    def latest(self): return (1, datetime.now(UTC)) if self.active else None
    def activate(self, i): self.active = i
    def figure_files(self, i): return {f["file"] for f in self.rows[1].data["figures"]}
    def figure(self, i, f): return None
    def derived(self, i): return list(self.parts.values())
    def put_derived(self, i, p): self.parts[p.part] = p
class Docs:
    def __init__(self): self.docs = []
    def list(self, area): return [d for d in self.docs if d.area == area]
    def add(self, d): d = dataclasses.replace(d, id=len(self.docs) + 1); self.docs.append(d); return d
    def delete(self, i): self.docs = [d for d in self.docs if d.id != i]; return True
    def active_ids(self, area): return [d.id for d in self.docs if d.area == area]
    def load(self, ids): return [d for d in self.docs if d.id in ids]
    def sources_off(self, area): return set()
def tutor(key): return Measured(lambda: BY_KEY[key], "eu-west-1")
out = {}
# 1. Adaptació sencera, com la fa el navegador
service = TfmMemoryService(Memory(), tutor(REVIEW_MODEL)); 
new = data["new"]; vid = service.upload("TFM_v8.4_repas.odt", None, new["sections"], new["figures"]).id; service.activate(vid)
parts = {f"decisions/{g['title']}": g["items"] for g in data["decisions"]} | {"concepts": data["concepts"], "architectures": data["architectures"], "glossary": service.glossary_items()}
SIZE = {"decisions": 12, "concepts": 10, "architectures": 5, "glossary": 20}
questions = [i["q"] for g in data["decisions"] for i in g["items"]]
times, errors, report, added = [], [], {}, set()
original = service._reviewer.review; replies = {}
def spy(document, prompt, *a):
    text = original(document, prompt, *a); replies[prompt] = text; return text
service._reviewer.review = spy
def adapt(part):
    items, kind = parts[part], part.split("/")[0]; size = SIZE[kind]
    title = {"decisions": "q", "glossary": "term"}.get(kind, "name"); done, changes, pairs = [], {"changed": [], "added": [], "removed": []}, []
    known = questions if kind == "decisions" else [i[title] for i in items]
    for at in range(0, len(items), size):
        piece = items[at:at + size]
        for attempt in itertools.count(1):
            t = time.time()
            try:
                r = service.review(vid, part, piece, known, at + size >= len(items)); times.append(time.time() - t); break
            except Exception as e:
                errors.append(f"{part}@{at}: {type(e).__name__}: {e} ({time.time() - t:.0f}s)")
                if attempt == 3: r = {"items": piece, "changes": {}}; break
        done += r["items"]; [changes[k].extend(v) for k, v in r["changes"].items()]
        gone = set(r["changes"].get("removed", [])); left = [i for i in piece if i[title] not in gone]
        pairs += [{"camp": k, "abans": a[k], "despres": b[k]} for a, b in zip(left, r["items"]) for k in a if a[k] != b.get(k)]
        pairs += [{"nova": i} for i in r["items"][len(left):]]
    repeated = {q for q in changes["added"] if q.lower() in added}; added.update(q.lower() for q in changes["added"] if kind == "decisions")
    done = [i for i in done if i[title] not in repeated]
    service.save_part(vid, part, done, changes); report[part] = {"changes": changes, "pairs": pairs, "repetides": sorted(repeated)}
start = time.time(); first, *rest = parts; adapt(first)
with ThreadPoolExecutor(3) as pool: list(pool.map(adapt, rest))
out["adaptacio"] = {"segons": round(time.time() - start), "crides": len(times), "crida_max": round(max(times), 1), "errors": errors, "us": usage[:], "canvis": report, "respostes": list(replies.values())}
print({k: v for k, v in out["adaptacio"].items() if k not in ("us", "canvis", "respostes")}, {k: sum(u.get(k, 0) for u in usage) for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")}, {u["model"] for u in usage}, flush=True)
print("PROPOSTES DEL MODEL (abans de filtrar):"); [print(r) for r in replies.values()]
print("CANVIS QUE QUEDEN:"); [print(part, json.dumps(r, ensure_ascii=False)) for part, r in report.items() if any(r["changes"].values())]
if "--nomes-adaptacio" in sys.argv: Path(sys.argv[3]).write_text(json.dumps(out, ensure_ascii=False, indent=1)); sys.exit()
# 2. Documents afegits, amb Opus i amb un document inventat que cap model no pot saber
library = StudyLibrary(Docs())
library.add("aws", "Apunts de la feina.pdf", [{"title": "Cues", "text": "A la nostra empresa, la cua SQS de comandes té un visibility timeout de 437 segons i la DLQ es diu «peix-podrit». El límit de reintents és 9."}, {"title": "Còpies", "text": "Les còpies de seguretat es fan els dimarts a les 03:20 a la regió eu-south-2."}])
library.add("tfm", "Correu del tutor.txt", [{"title": "Comentaris", "text": "El tutor demana que la defensa duri 17 minuts i que la primera diapositiva sigui la Figura 5.3."}])
asks = {
  "aws-document": lambda: TutorService(DocumentedTutor(tutor("opus-5-6"), library, "aws")).ask_stream("SQS", "", "Quin visibility timeout tenim a la cua de comandes, com es diu la DLQ, i què vol dir tot plegat?", []),
  "aws-sense": lambda: TutorService(DocumentedTutor(tutor("opus-5-6"), StudyLibrary(Docs()), "aws")).ask_stream("SQS", "", "Quin visibility timeout tenim a la cua de comandes i com es diu la DLQ?", []),
  "tfm-document": lambda: TfmTutorService(DocumentedTutor(tutor("opus-5-6"), library, "tfm"), service.knowledge).ask_stream("", "", "Quant ha de durar la defensa segons el tutor, i com explicaria H1 en aquest temps?", []),
}
def ask(name):
    t = time.time(); first = None; text = ""; error = ""
    try:
        for p in asks[name]():
            first = first or time.time() - t; text += p if isinstance(p, str) else json.dumps(p, ensure_ascii=False)
    except Exception as e: error = f"{type(e).__name__}: {e}"
    out[name] = {"primer": first, "total": time.time() - t, "error": error, "text": text}; print(name, round(time.time() - t, 1), error, len(text), flush=True)
for name in asks: ask(name)
out["us_total"] = usage
Path(sys.argv[3]).write_text(json.dumps(out, ensure_ascii=False, indent=1))
