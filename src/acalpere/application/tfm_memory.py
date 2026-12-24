"""Memòria del TFM pujada des de la web: versions i contingut d'estudi que s'hi adapta.

La memòria que porta el codi (acalpere/tfm/knowledge.json) val mentre no se'n puja cap de més nova.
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
        "on es justifica (el que hi ha entre claudàtors a la memòria). «extra»: true vol dir que "
        "el motiu no consta a la memòria; posa-hi false si ara sí que hi consta."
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


def clean_item(kind: str, raw: object, slugs: set[str], base: dict | None = None) -> dict | None:
    """Una fitxa vàlida a partir del que ha escrit el model (o el navegador), o None."""
    if not isinstance(raw, dict):
        return None
    item = dict(base or {})
    for name, limit in FIELDS[kind].items():
        if name in raw:
            value = " ".join(str(raw[name] or "").split())
            if name == "section":
                value = find_section(value, slugs)
                if not value:
                    continue  # un apartat que no existeix: es queda el d'abans
            if len(value) > limit or (not value and name not in OPTIONAL):
                return None
            item[name] = value
    if kind == "decisions":
        item.setdefault("section", "")
        extra = raw.get("extra", item.get("extra"))
        item.pop("extra", None)
        if extra is True:
            item["extra"] = True
    if kind == "architectures" and "flow" in raw:
        flow = raw["flow"]
        steps = [" ".join(str(s).split())[:200] for s in flow] if isinstance(flow, list) else []
        if not 2 <= len(steps) <= 12 or not all(steps):
            return None
        item["flow"] = steps
    if kind in ("concepts", "architectures"):
        slug = str(item.get("slug") or raw.get("slug") or "")
        item["slug"] = slug if re.fullmatch(r"[a-z0-9-]{1,80}", slug) else _slug(item)
    if kind == "glossary":
        aliases = item.get("aliases", raw.get("aliases", []))
        item["aliases"] = [str(a)[:MAX_TERM] for a in aliases] if isinstance(aliases, list) else []
    wanted = set(FIELDS[kind]) | ({"flow"} if kind == "architectures" else set())
    return item if wanted <= set(item) else None


def _slug(item: dict) -> str:
    return re.sub(r"[^a-z0-9]+", "-", str(item.get("name", "")).lower()).strip("-")[:80] or "nou"


class TfmMemoryService:
    def __init__(self, repo: MemoryRepository, reviewer: Reviewer):
        self._repo = repo
        self._reviewer = reviewer
        self._baked = TfmKnowledge()
        self._cached: tuple[int, TfmKnowledge] | None = None

    # --- la memòria que val ara -----------------------------------------------------------

    def current_id(self) -> int | None:
        """La versió pujada que val, o None si val la del codi (cap de pujada, o la del codi
        s'ha importat després)."""
        latest = self._repo.latest()
        if latest is None:
            return None
        imported = self._baked.data.get("imported_at")
        if imported and datetime.fromisoformat(str(imported)) > latest[1]:
            return None
        return latest[0]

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
        changed: list[str],
        extend: bool,
    ) -> dict:
        """Repassa unes quantes fitxes amb la memòria nova al davant. No desa res: torna les fitxes
        tal com han de quedar i què ha canviat. `known`: tots els títols del grup, per no repetir-ne
        cap; `extend`: si pot proposar fitxes noves."""
        kind = kind_of(part)
        version = self._get(version_id)
        slugs = {str(s["slug"]) for s in version.data["sections"]}
        if not 1 <= len(items) <= MAX_ITEMS:
            raise InvalidInput("Nombre de fitxes no vàlid")
        prompt = self._prompt(kind, part, items, known, changed, extend)
        reply = self._parse(self._reviewer.review(self._document(version.data), prompt))
        title = "q" if kind == "decisions" else "term" if kind == "glossary" else "name"

        edits = {}
        for raw in reply["canvis"]:
            number = raw.get("id") if isinstance(raw, dict) else None
            if isinstance(number, int) and 1 <= number <= len(items):
                edits[number] = raw
        drop = {n for n in reply["treu"] if isinstance(n, int) and 1 <= n <= len(items)}
        if len(drop) * 2 > len(items):  # treure'n més de la meitat no és un repàs: no se'n fa cas
            drop = set()

        result: list[dict] = []
        changes: dict[str, list[str]] = {"changed": [], "added": [], "removed": []}
        for number, item in enumerate(items, 1):
            if number in drop:
                changes["removed"].append(str(item.get(title, "")))
                continue
            new = clean_item(kind, edits[number], slugs, item) if number in edits else None
            if new and new != item:
                changes["changed"].append(str(new[title]))
            result.append(new or item)
        taken = {str(name).casefold() for name in known}
        for raw in reply["nous"][:4] if extend else []:
            new = clean_item(kind, raw, slugs)
            if new and str(new[title]).casefold() not in taken:
                taken.add(str(new[title]).casefold())
                changes["added"].append(str(new[title]))
                result.append(new)
        return {"items": result, "changes": changes}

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
    def _document(data: dict) -> str:
        blocks = [f"[{s['slug']}] {s['title']}\n{s.get('text', '')}" for s in data["sections"]]
        return "MEMÒRIA DEL TFM (versió actual, sencera):\n\n" + "\n\n".join(blocks)

    @staticmethod
    def _prompt(
        kind: str, part: str, items: list[dict], known: list[str], changed: list[str], extend: bool
    ) -> str:
        numbered = [
            {"id": n, **{k: v for k, v in item.items() if k not in ("slug", "aliases")}}
            for n, item in enumerate(items, 1)
        ]
        group = f" del grup «{part.split('/', 1)[1]}»" if "/" in part else ""
        prompt = f"Repassa aquestes fitxes{group}. {ABOUT[kind]}\n\n"
        if changed:
            prompt += "Apartats de la memòria que han canviat: " + "; ".join(changed) + ".\n\n"
        prompt += (
            "FITXES:\n" + json.dumps(numbered, ensure_ascii=False) + "\n\n"
            "Compara cada fitxa amb la memòria actual, dada per dada (xifres, noms, sistemes, "
            "decisions, conclusions). Toca només les que ara diuen alguna cosa falsa o "
            "incompleta; si una fitxa encara és certa, no la canviïs per millorar-ne l'estil. "
            "Treu només les que parlen d'una cosa que el treball ja no fa.\n"
        )
        if extend:
            prompt += (
                "Afegeix fitxes noves només si la memòria té una cosa important d'aquest grup que "
                "encara no surt en cap fitxa (tres com a màxim). Ja hi ha: "
                + "; ".join(known)
                + ".\n"
            )
        fields = [*FIELDS[kind], *(["flow"] if kind == "architectures" else [])]
        fields += ["extra"] if kind == "decisions" else []
        return prompt + (
            'Respon NOMÉS amb aquest JSON: {"canvis": [{"id": 1, …només els camps que canvien}], '
            '"treu": [ids], "nous": ['
            + ("{" + ", ".join(f'"{f}": …' for f in fields) + "}" if extend else "")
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
