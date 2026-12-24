"""Prova real dels models amb el codi nou. Ús: python prova_models.py <carpeta del codi> <sortida.json>"""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
root = Path(sys.argv[1])
sys.path[:0] = [str(root / "src"), str(root / "poemes/src")]
from acalpere.adapters.tutor import BedrockTutor
from acalpere.application.gci_tutor import GciTutorService
from acalpere.application.tfm_tutor import TfmKnowledge, TfmTutorService
from acalpere.application.tutor import TutorService
from acalpere.domain.tutor_models import MODELS

class Measured(BedrockTutor):
    def _events(self, model, body):
        self.rounds += 1
        for e in super()._events(model, body):
            if e["type"] == "message_start":
                self.tin += e["message"]["usage"]["input_tokens"]
            if e["type"] == "message_delta":
                self.tout += e["usage"]["output_tokens"]
            yield e

def run(model, name, ask):
    t = Measured(lambda: model, "eu-west-1"); t.warm()
    t.rounds = t.tin = t.tout = 0
    start = time.time(); first = None; text = ""; error = ""
    try:
        out = ask(t)
        for piece in ([out] if isinstance(out, str) else out):
            if first is None: first = time.time() - start
            text += piece if isinstance(piece, str) else json.dumps(piece, ensure_ascii=False) + "\n"
    except Exception as e:
        error = f"{type(e).__name__}: {e}"
    cost = (t.tin * model.price_in + t.tout * model.price_out) / 1e6
    r = dict(model=model.key, prova=name, primer=first and round(first, 1), total=round(time.time() - start, 1),
             rondes=t.rounds, entrada=t.tin, sortida=t.tout, dolars=round(cost, 4), error=error, text=text)
    print({k: v for k, v in r.items() if k != "text"}, len(text), flush=True)
    return r

CHAT = [
    ("tfm-significat", lambda t: TfmTutorService(t, TfmKnowledge).ask_stream("", "", "Per què un mètode tan senzill com BM25 va guanyar els models de llenguatge moderns a l'hora de trobar concursos?", [])),
    ("tfm-revisa", lambda t: TfmTutorService(t, TfmKnowledge).ask_stream("", "", "Què és el F1 macro i com l'he fet servir? Hi ha res que un tribunal em podria criticar?", [])),
    ("tfm-curta", lambda t: TfmTutorService(t, TfmKnowledge).ask_stream("", "", "Quantes bases netes hi ha?", [])),
    ("aws", lambda t: TutorService(t).ask_stream("SQS", "", "Quina diferència hi ha entre SQS i SNS i quan faig servir cadascun?", [])),
    ("gsi", lambda t: GciTutorService(t).ask_stream("", "", "Explica'm què és el model OSI", [])),
]
LONG = [
    ("quiz10", lambda t: TutorService(t).quiz("SQS", "avancat", 10)),
    ("examen1", lambda t: TutorService(t).exam("nova", 1, [])),
    ("test5", lambda t: GciTutorService(t).test("El termini màxim per resoldre és de tres mesos. La Llei 39/2015 regula el procediment administratiu comú. TCP és orientat a connexió; UDP no.", 5, [])),
]
def review(t):
    memoria = "\n\n".join(f"{x['title']}\n{x['text']}" for x in TfmKnowledge().sections)
    return t.review(memoria, "Torna només un JSON amb la forma {\"conceptes\": [{\"nom\": \"\", \"definicio\": \"\"}]} amb els 5 conceptes més importants.")

wanted = {"opus-5-6": CHAT + LONG, "sonnet-5-6": CHAT[:2] + LONG[:1], "haiku-4-5": CHAT[:2], "haiku-5-5": CHAT[:2] + [("review", review)], "opus-5-5": CHAT[:1], "fable-5-2": CHAT[:1]}
with ThreadPoolExecutor(6) as pool:
    jobs = [pool.submit(run, m, n, f) for m in MODELS for n, f in wanted[m.key]]
results = [j.result() for j in jobs]
Path(sys.argv[2]).write_text(json.dumps(results, ensure_ascii=False, indent=1))
