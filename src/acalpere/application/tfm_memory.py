"""Memòria del TFM pujada des de la web: versions i contingut d'estudi que s'hi adapta.

La memòria que porta el codi (acalpere/tfm/knowledge.json) només val mentre no se'n puja cap.
El navegador llegeix l'.odt i n'envia els apartats i les figures; després demana, tros a tros, que
es repassin «Decisions», conceptes, arquitectures i glossari amb la memòria nova al davant.
"""

from __future__ import annotations

import json
import re
from datetime import UTC, datetime

from ..domain.errors import InvalidInput, NotFound, Unavailable
from ..domain.glossary import GlossaryTerm
from ..domain.ports import MemoryRepository, Reviewer
from ..domain.tfm import DerivedPart, MemoryVersion
from .glossary import MAX_MEANING, MAX_TERM, seed_terms
from .tfm_tutor import TfmKnowledge

MAX_SECTIONS = 400
MAX_CHARS = 600_000
MAX_FIGURES = 80
MAX_PNG = 3_000_000
MAX_ITEMS = 20  # fitxes per crida: la resposta ha de cabre en els 30 s de l'API
MIN_QUOTE = 14  # caràcters: una cita més curta sortiria per casualitat
MAX_DIFFERENCES = 40_000
KEEP = 4  # versions que es guarden per poder tornar enrere
FIGURE_FILE = re.compile(r"figura-\d+-\d+\.png")
PARTS = re.compile(r"(decisions/.{1,90}|concepts|architectures|glossary)")

# Camps de cada mena de fitxa: nom -> llargada màxima.
FIELDS: dict[str, dict[str, int]] = {
    "decisions": {"q": 200, "a": 420, "section": 100},
    "concepts": {"name": 80, "category": 60, "tagline": 200, "query": 300},
    "architectures": {"name": 80, "tagline": 200, "query": 300},
    "glossary": {"term": MAX_TERM, "meaning": MAX_MEANING},
}
OPTIONAL = {"section"}
ABOUT = {
    "decisions": (
        "Són preguntes de tribunal («per què has…?») amb la resposta («a») en primera o tercera "
        "persona, de 3 o 4 línies i 320 caràcters com a màxim. «section» és el codi de l'apartat "
        "on es justifica (el que hi ha entre claudàtors a la memòria)."
    ),
    "concepts": (
        "Són conceptes que cal saber defensar: «name», «category», «tagline» (una frase) i "
        "«query» (paraules clau per trobar-lo a la memòria)."
    ),
    "architectures": (
        "Són recorreguts del treball: «name», «tagline» (una frase), «query» (paraules clau per "
        "trobar-lo a la memòria) i «flow» (els passos, en ordre)."
    ),
    "glossary": (
        "Són termes del glossari: «term» i «meaning» (una sola frase de 25 paraules com a màxim, "
        "sense xifres de resultats)."
    ),
}


def kind_of(part: str) -> str:
    if not PARTS.fullmatch(part):
        raise InvalidInput("Contingut desconegut")
    return part.split("/")[0]


def find_section(slug: str, slugs: set[str]) -> str:
    """L'apartat `slug`; si només ha canviat de número (3.7 → 3.6), el d'ara. Buit si no hi és."""

    def title(text: str) -> str:
        return re.sub(r"^(?:\d+-)+(?=[a-z])", "", text)

    if slug in slugs:
        return slug
    return next((s for s in sorted(slugs) if slug and title(s) == title(slug)), "")


def clean_item(kind: str, raw: object, slugs: set[str]) -> dict | None:
    """Una fitxa vàlida a partir del que ha escrit el model (o el navegador), o None."""
    if not isinstance(raw, dict):
        return None
    item: dict = {}
    for name, limit in FIELDS[kind].items():
        value = " ".join(str(raw.get(name) or "").split())
        if name == "section":
            value = find_section(value, slugs)
        if len(value) > limit or (not value and name not in OPTIONAL):
            return None
        item[name] = value
    if kind == "decisions" and raw.get("extra") is True:
        item["extra"] = True
    if kind == "architectures":
        flow = raw.get("flow")
        steps = [" ".join(str(s).split())[:200] for s in flow] if isinstance(flow, list) else []
        if not 2 <= len(steps) <= 12 or not all(steps):
            return None
        item["flow"] = steps
    if kind in ("concepts", "architectures"):
        slug = str(raw.get("slug") or "")
        item["slug"] = slug if re.fullmatch(r"[a-z0-9-]{1,80}", slug) else _slug(item)
    if kind == "glossary":
        aliases = raw.get("aliases", [])
        item["aliases"] = [str(a)[:MAX_TERM] for a in aliases] if isinstance(aliases, list) else []
    return item


def _plain(text: str) -> str:
    """Només les paraules i les xifres, amb un espai a cada banda: per buscar-hi frases senceres."""
    return " " + " ".join(re.findall(r"\w+", text.casefold())) + " "


class Evidence:
    """El que una memòria diu i l'anterior no. Un canvi només val si el model en cita la frase."""

    def __init__(self, data: dict, previous: dict | None):
        self.text = self._join(data)
        self.previous = self._join(previous) if previous else None
        self.now = _plain(self.text)
        self.before = _plain(self.previous) if self.previous is not None else ""

    @staticmethod
    def _join(data: dict) -> str:
        return "\n".join(f"{s['title']}\n{s.get('text', '')}" for s in data["sections"])

    def is_new(self, quote: object) -> bool:
        words = _plain(str(quote or ""))
        return len(words) >= MIN_QUOTE and words in self.now and words not in self.before

    def is_gone(self, quote: object) -> bool:
        words = _plain(str(quote or ""))
        return len(words) >= MIN_QUOTE and words in self.before and words not in self.now

    def knows_figures(self, text: str, already: str = "") -> bool:
        """Cap xifra que no surti a la memòria (ni al text que ja hi havia)."""
        known = self.now + _plain(already)
        return all(_plain(n) in known for n in re.findall(r"\d+(?:[.,]\d+)*", text))

    def differences(self) -> str:
        """Les frases noves i les que ja no hi són, per posar-les al davant del model."""
        if self.previous is None:
            return ""
        blocks = []
        for title, text, other in (
            ("FRASES QUE ARA HI SÓN I ABANS NO", self.text, self.before),
            ("FRASES QUE HI HAVIA ABANS I ARA NO", self.previous, self.now),
        ):
            parts = (p.lstrip("- ").rstrip() for p in re.split(r"(?<=[.;:?!])\s+|\n", text))
            found = [p for p in parts if len(_plain(p)) > 3 and _plain(p) not in other]
            shown = "\n".join(f"- {p}" for p in dict.fromkeys(found))
            blocks.append(f"{title}:\n{shown[:MAX_DIFFERENCES] or '(cap)'}")
        return "\n\n".join(blocks)


def correct(item: dict, wrong: str, right: str) -> dict:
    """La fitxa amb el tros `wrong` canviat per `right` allà on surti, i la resta igual. Mai un tros
    de paraula ni de xifra."""
    if not wrong:
        return item
    pattern = re.compile(rf"(?<!\w)(?<!\d[.,]){re.escape(wrong)}(?!\w)(?![.,]\d)")

    def fix(value: object) -> object:
        return pattern.sub(lambda _: right, value) if isinstance(value, str) else value

    fixed = {k: fix(v) for k, v in item.items() if k not in ("section", "slug", "aliases", "flow")}
    if "flow" in item:
        fixed["flow"] = [fix(step) for step in item["flow"]]
    return {**item, **fixed}


def _slug(item: dict) -> str:
    return re.sub(r"[^a-z0-9]+", "-", str(item.get("name", "")).lower()).strip("-")[:80] or "nou"


class TfmMemoryService:
    def __init__(self, repo: MemoryRepository, reviewer: Reviewer):
        self._repo = repo
        self._reviewer = reviewer
        self._baked = TfmKnowledge()
        self._cached: tuple[int, TfmKnowledge] | None = None
        self._compared: tuple[int | None, Evidence] | None = None

    # --- la memòria que val ara -----------------------------------------------------------

    def current_id(self) -> int | None:
        """La versió pujada que val, o None si val la del codi. Mentre n'hi ha una de pujada mana
        ella, encara que després es publiqui l'app amb una altra; per tornar a la del codi hi ha
        `use_original`."""
        latest = self._repo.latest()
        return latest[0] if latest else None

    def knowledge(self) -> TfmKnowledge:
        version_id = self.current_id()
        if version_id is None:
            return self._baked
        if self._cached is None or self._cached[0] != version_id:
            version = self._get(version_id)
            loaded = TfmKnowledge(version.data, lambda file: self._repo.figure(version_id, file))
            self._cached = (version_id, loaded)
        return self._cached[1]

    def current(self) -> dict | None:
        """La versió pujada que val, amb el contingut adaptat; None si val la del codi."""
        version_id = self.current_id()
        if version_id is None:
            return None
        return {
            "id": version_id,
            "knowledge": self._get(version_id).data,
            "derived": self._repo.derived(version_id),
        }

    def glossary(self) -> list[GlossaryTerm] | None:
        """Els termes inicials del glossari adaptats a la memòria pujada, si n'hi ha."""
        version_id = self.current_id()
        if version_id is None:
            return None
        part = next((p for p in self._repo.derived(version_id) if p.part == "glossary"), None)
        if part is None:
            return None
        return [
            GlossaryTerm(i["term"], i["meaning"], tuple(i.get("aliases", ()))) for i in part.items
        ]

    def glossary_items(self) -> list[dict]:
        """Els termes inicials que valen ara, com a fitxes per repassar."""
        terms = self.glossary()
        if terms is None:
            terms = seed_terms("tfm")
        return [{"term": t.term, "meaning": t.meaning, "aliases": list(t.aliases)} for t in terms]

    # --- pujar una versió -----------------------------------------------------------------

    def upload(
        self,
        filename: str,
        saved_at: datetime | None,
        sections: list[dict],
        figures: list[dict],
    ) -> MemoryVersion:
        """Desa el text d'una memòria nova. No val fins que té les figures i s'activa."""
        if not sections or not any(s["text"].strip() for s in sections):
            raise InvalidInput("El document no té cap apartat amb text")
        if len(sections) > MAX_SECTIONS or sum(len(s["text"]) for s in sections) > MAX_CHARS:
            raise InvalidInput("El document és massa llarg")
        if len({s["slug"] for s in sections}) != len(sections):
            raise InvalidInput("Hi ha apartats repetits")
        files = [f["file"] for f in figures]
        if len(files) > MAX_FIGURES or len(set(files)) != len(files):
            raise InvalidInput("Les figures no són vàlides")
        if not all(FIGURE_FILE.fullmatch(file) for file in files):
            raise InvalidInput("Les figures no són vàlides")
        now = datetime.now(UTC)
        data = {
            "title": self._baked.data.get("title", ""),
            "subtitle": self._baked.data.get("subtitle", ""),
            "source": filename,
            "source_updated_at": (saved_at or now).isoformat(),
            "imported_at": now.isoformat(),
            "based_on": self.current_id(),  # amb què es compara; None: la que porta el codi
            "sections": sections,
            "figures": figures,
        }
        return self._repo.add(MemoryVersion(None, filename, saved_at, data=data))

    def put_figure(self, version_id: int, file: str, png: bytes) -> None:
        version = self._get(version_id)
        if file not in {f["file"] for f in version.data["figures"]}:
            raise NotFound("Aquesta figura no és a la memòria")
        if len(png) > MAX_PNG:
            raise InvalidInput(f"La figura {file} pesa massa")
        self._repo.put_figure(version_id, file, png)

    def activate(self, version_id: int) -> None:
        """La versió passa a valer. La primera vegada hereta el contingut adaptat de l'anterior,
        pendent de repassar."""
        version = self._get(version_id)
        missing = {f["file"] for f in version.data["figures"]} - self._repo.figure_files(version_id)
        if missing:
            raise InvalidInput(f"Falten figures per pujar: {', '.join(sorted(missing))}")
        previous = self.current_id()
        if previous is not None and previous != version_id and not self._repo.derived(version_id):
            for part in self._repo.derived(previous):
                self._repo.put_derived(version_id, DerivedPart(part.part, part.items))
        self._repo.activate(version_id)
        others = [v.id for v in self._repo.list() if v.id != version_id]
        for old in others[KEEP - 1 :]:
            self._repo.delete(old)

    def use_original(self) -> None:
        """Torna a la memòria que porta el codi."""
        self._repo.activate(None)

    def versions(self) -> list[MemoryVersion]:
        return [v for v in self._repo.list() if v.activated_at or self._complete(v.id)]

    def _complete(self, version_id: int) -> bool:
        wanted = {f["file"] for f in self._get(version_id).data["figures"]}
        return wanted <= self._repo.figure_files(version_id)

    def figure(self, version_id: int, file: str) -> bytes:
        png = self._repo.figure(version_id, file) if FIGURE_FILE.fullmatch(file) else None
        if png is None:
            raise NotFound("Aquesta figura no hi és")
        return png

    # --- adaptar el contingut -------------------------------------------------------------

    def review(
        self,
        version_id: int,
        part: str,
        items: list[dict],
        known: list[str],
        extend: bool,
    ) -> dict:
        """Repassa unes quantes fitxes amb la memòria nova al davant. No desa res: torna les fitxes
        tal com han de quedar i què ha canviat. El model només assenyala trossos falsos i en cita
        la prova: si la cita no es troba a la memòria, no es toca res. `known`: tots els títols que
        ja hi ha, per no repetir-ne cap; `extend`: si pot proposar fitxes noves."""
        kind = kind_of(part)
        version = self._get(version_id)
        slugs = {str(s["slug"]) for s in version.data["sections"]}
        if not 1 <= len(items) <= MAX_ITEMS:
            raise InvalidInput("Nombre de fitxes no vàlid")
        evidence = self._evidence(version)
        prompt = self._prompt(kind, part, items, known, extend)
        reply = self._parse(self._reviewer.review(self._document(version.data, evidence), prompt))
        title = "q" if kind == "decisions" else "term" if kind == "glossary" else "name"

        def numbered(raw: object) -> int | None:
            number = raw.get("id") if isinstance(raw, dict) else None
            return number if isinstance(number, int) and 1 <= number <= len(items) else None

        fixed = dict(enumerate(items, 1))
        for raw in reply["canvis"]:
            number = numbered(raw)
            if number is None or not evidence.is_new(raw.get("cita")):
                continue
            wrong, right = str(raw.get("fals") or "").strip(), str(raw.get("nou") or "").strip()
            new = correct(fixed[number], wrong, right)
            if clean_item(kind, new, slugs) and evidence.knows_figures(right, wrong):
                fixed[number] = new
        drop = {
            numbered(r) for r in reply["treu"] if numbered(r) and evidence.is_gone(r.get("cita"))
        }
        if len(drop) * 2 > len(items):  # treure'n més de la meitat no és un repàs: no se'n fa cas
            drop = set()

        result: list[dict] = []
        changes: dict[str, list[str]] = {"changed": [], "added": [], "removed": []}
        for number, item in enumerate(items, 1):
            if number in drop:
                changes["removed"].append(str(item.get(title, "")))
                continue
            if fixed[number] != item:
                changes["changed"].append(str(fixed[number][title]))
            result.append(fixed[number])
        taken = {_plain(name) for name in known}
        for raw in reply["nous"][:3] if extend else []:
            new = clean_item(kind, raw, slugs)
            if not new or not evidence.is_new(raw.get("cita")) or _plain(new[title]) in taken:
                continue
            if evidence.knows_figures(" ".join(str(v) for k, v in new.items() if k != "section")):
                taken.add(_plain(new[title]))
                changes["added"].append(str(new[title]))
                result.append(new)
        return {"items": result, "changes": changes}

    def _evidence(self, version: MemoryVersion) -> Evidence:
        if self._compared is None or self._compared[0] != version.id:
            base = version.data.get("based_on")
            before = self._repo.get(base) if base else None
            # Si la versió d'on ve ja s'ha esborrat, no hi ha res per comparar.
            previous = before.data if before else None if base else self._baked.data
            self._compared = (version.id, Evidence(version.data, previous))
        return self._compared[1]

    def save_part(self, version_id: int, part: str, items: list[dict], changes: dict) -> None:
        """Desa un grup sencer ja repassat."""
        kind = kind_of(part)
        version = self._get(version_id)
        slugs = {str(s["slug"]) for s in version.data["sections"]}
        clean = [clean_item(kind, item, slugs) for item in items]
        if not clean or len(clean) > 400 or not all(clean):
            raise InvalidInput("Hi ha fitxes que no són vàlides")
        names = ("changed", "added", "removed")
        summary = {n: [str(t)[:200] for t in changes.get(n, [])][:400] for n in names}
        self._repo.put_derived(version_id, DerivedPart(part, clean, True, summary))

    @staticmethod
    def _document(data: dict, evidence: Evidence) -> str:
        blocks = [f"[{s['slug']}] {s['title']}\n{s.get('text', '')}" for s in data["sections"]]
        text = "MEMÒRIA DEL TFM (versió actual, sencera):\n\n" + "\n\n".join(blocks)
        differences = evidence.differences()
        return f"{text}\n\n=====\n\n{differences}" if differences else text

    @staticmethod
    def _prompt(kind: str, part: str, items: list[dict], known: list[str], extend: bool) -> str:
        hidden = ("slug", "aliases", "section", "extra")
        numbered = [
            {"id": n, **{k: v for k, v in item.items() if k not in hidden}}
            for n, item in enumerate(items, 1)
        ]
        group = f" del grup «{part.split('/', 1)[1]}»" if "/" in part else ""
        prompt = (
            f"Repassa aquestes fitxes{group}. {ABOUT[kind]}\n\n"
            "FITXES:\n" + json.dumps(numbered, ensure_ascii=False) + "\n\n"
            "Són bones i estan ben escrites: el normal és que la majoria es quedin com estan. "
            "Compara-les, dada per dada (xifres, noms, sistemes, decisions, conclusions), amb les "
            "frases que han canviat a la memòria.\n\n"
            "- «canvis»: només quan una frase nova de la memòria fa FALS un tros de la fitxa. "
            "No n'hi ha prou que la memòria ho digui d'una altra manera, amb més detall o que hi "
            "falti alguna cosa. «fals» és el tros de la fitxa que ara és fals, copiat lletra per "
            "lletra i tan curt com es pugui; «nou» és el que hi va al seu lloc, i la frase sencera "
            "s'ha de llegir bé; «cita» és la frase nova de la memòria que ho demostra, copiada "
            "lletra per lletra (de 5 a 25 paraules seguides). Si una fitxa té dos trossos falsos, "
            "són dos canvis amb el mateix «id».\n"
            "- «treu»: només si la fitxa parla d'una cosa que el treball ja no fa. «cita» és la "
            "frase que hi havia abans i ara no.\n"
        )
        fields = [*FIELDS[kind], *(["flow"] if kind == "architectures" else [])]
        if extend:
            prompt += (
                "- «nous»: com a molt una o dues fitxes, i només si una frase nova de la memòria "
                "explica una cosa important d'aquest grup que cap fitxa no tracta. Tota la "
                "resposta ha de sortir de la memòria: si no hi consta el motiu, no facis la fitxa. "
                "«cita» és la frase nova on consta. Ja hi ha: " + "; ".join(known) + ".\n"
            )
        new = "{" + ", ".join(f'"{f}": …' for f in [*fields, "cita"]) + "}" if extend else ""
        return prompt + (
            '\nRespon NOMÉS amb aquest JSON: {"canvis": [{"id": 1, "fals": "…", "nou": "…", '
            '"cita": "…"}], "treu": [{"id": 2, "cita": "…"}], "nous": ['
            + new
            + "]}. Si no cal res, deixa les tres llistes buides."
        )

    @staticmethod
    def _parse(raw: str) -> dict[str, list]:
        try:
            reply = json.loads(raw[raw.index("{") : raw.rindex("}") + 1])
            lists = {name: reply.get(name, []) for name in ("canvis", "treu", "nous")}
        except (ValueError, AttributeError):
            lists = {}
        if not lists or not all(isinstance(value, list) for value in lists.values()):
            raise Unavailable("No he pogut repassar aquest tros. Torna-ho a provar.")
        return lists

    def _get(self, version_id: int) -> MemoryVersion:
        version = self._repo.get(version_id)
        if version is None:
            raise NotFound("Aquesta versió de la memòria no hi és")
        return version
