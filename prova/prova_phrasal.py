"""Prova real de l'app de phrasal verbs. Ús: python prova_phrasal.py <carpeta del codi> <sortida.json>"""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
root = Path(sys.argv[1]); sys.path[:0] = [str(root / "src"), str(root / "poemes/src")]
from acalpere.adapters.speech import PollySpeaker
from acalpere.adapters.tutor import BedrockTutor
from acalpere.application.phrasal import PhrasalService, base_verbs
from acalpere.domain.tutor_models import BY_KEY
class Repo:
    def __init__(s): s.mine = []
    def own(s, u): return s.mine
    def cards(s, u): return {}
    def add_own(s, u, key, item): s.mine.append(item)
def service(): return PhrasalService(Repo(), None, BedrockTutor(lambda: BY_KEY["opus-5-6"], "eu-west-1"))
def add(verb):
    s = service(); s.add(1, verb); return json.dumps(s._repo.mine, ensure_ascii=False)
LEARN = "give up, pick up, run out of, look forward to"
TALK = [("user", "Hi! Yesterday I have picked up my sister from the station."), ("assistant", "Oh nice! Was the train on time, or did you have to wait?")]
jobs = {
    "afegeix drop by": lambda: add("drop by"),
    "afegeix inventat": lambda: add("banana up"),
    "frases noves": lambda: json.dumps(service().fresh_examples(1, [v.key for v in base_verbs()[:12]]), ensure_ascii=False),
    "conversa": lambda: "".join(service().ask_stream(1, "viatges", LEARN, "I waited one hour because the train have a problem, and I runned out of battery.", TALK, "conversa")),
    "correccio": lambda: "".join(service().ask_stream(1, "viatges", LEARN, "Acabem la conversa. Corregeix-me.", [*TALK, ("user", "I waited one hour because the train have a problem, and I runned out of battery."), ("assistant", "That sounds annoying! What are you looking forward to this week?"), ("user", "I look forward to see my friends.")], "conversa")),
    "pregunta": lambda: "".join(service().ask_stream(1, "", "", "Quina diferència hi ha entre give up i give in?", [])),
}
def run(name):
    t = time.time(); text = error = ""
    try: text = jobs[name]()
    except Exception as e: error = f"{type(e).__name__}: {e}"
    print(f"== {name}: {time.time() - t:.1f} s {error}\n{text}\n", flush=True); return dict(prova=name, segons=time.time() - t, error=error, text=text)
with ThreadPoolExecutor(3) as pool: out = list(pool.map(run, jobs))
polly = PollySpeaker("eu-west-1") if PollySpeaker.__init__.__code__.co_argcount > 1 else PollySpeaker()
for lang, text in (("ca-ES", "Bon dia"), ("en-GB", "I gave up coffee"), ("en-US", "I gave up coffee")):
    try: print("veu", lang, len(polly.synthesize(text, lang)), "bytes")
    except Exception as e: print("veu", lang, type(e).__name__, e)
Path(sys.argv[2]).write_text(json.dumps(out, ensure_ascii=False, indent=1))
