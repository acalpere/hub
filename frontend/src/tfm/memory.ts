/**
 * La memòria del TFM que val ara i tot el camí per canviar-la: llegir l'.odt, pujar-lo i adaptar-hi «Decisions»,
 * conceptes, arquitectures i glossari. La feina viu fora dels components: es pot navegar per l'app mentre es fa.
 */
import { useEffect, useSyncExternalStore } from "react";
import { ApiError, api } from "../api";
import { loadGlossary } from "../glossary/store";
import { ARCHITECTURES, CONCEPTS, DECISIONS, SECTIONS, applyMemory, type MemoryPart, type TfmSection, type UploadedMemory } from "./content";
import { figurePng, readMemory } from "./odt";

interface State {
  ready: boolean; // ja se sap quina memòria val
  version: number; // canvia amb el contingut: les pàgines es tornen a muntar
  memory: UploadedMemory | null;
  step: string; // què s'està fent; buit si res
  done: number;
  total: number;
  error: string;
}

let state: State = { ready: false, version: 0, memory: null, step: "", done: 0, total: 0, error: "" };
const listeners = new Set<() => void>();
function set(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((notify) => notify());
}
const subscribe = (notify: () => void) => { listeners.add(notify); return () => void listeners.delete(notify); };

// Còpia al navegador: l'app s'obre a l'instant i després comprova si la memòria ha canviat.
const CACHE = "tfm-memory";
function readCache(): UploadedMemory | null | undefined {
  try {
    const raw = localStorage.getItem(CACHE);
    return raw === null ? undefined : (JSON.parse(raw) as UploadedMemory | null);
  } catch { return undefined; }
}

function setMemory(memory: UploadedMemory | null) {
  if (state.ready && JSON.stringify(memory) === JSON.stringify(state.memory)) return;
  applyMemory(memory);
  try { localStorage.setItem(CACHE, JSON.stringify(memory)); } catch { /* sense emmagatzematge: es tornarà a demanar */ }
  set({ ready: true, memory, version: state.version + 1 });
}

let asked = false;
async function load() {
  if (asked) return;
  asked = true;
  const cached = readCache();
  if (cached !== undefined) setMemory(cached);
  try {
    setMemory(await api.tfmMemory());
  } catch {
    asked = false;
    if (!state.ready) set({ ready: true }); // sense servidor, val la que porta l'aplicació
  }
}

export function useMemory(): State {
  useEffect(() => void load(), []);
  return useSyncExternalStore(subscribe, () => state);
}

// --- pujar ---------------------------------------------------------------------------------

const plain = (section: TfmSection) => `${section.title} ${section.text}`.replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Títols dels apartats nous o amb el text canviat. */
export function changedSections(before: TfmSection[], after: TfmSection[]): string[] {
  const known = new Set(before.map(plain));
  return after.filter((section) => !known.has(plain(section))).map((section) => section.title);
}

/** `null` si no se sap (s'ha reprès una adaptació d'abans): llavors es repassa tot. */
let changed: string[] | null = null;

export async function uploadMemory(file: File) {
  if (state.step) return;
  set({ step: "Llegint el document…", done: 0, total: 0, error: "" });
  try {
    if (!/\.odt$/i.test(file.name)) throw new Error("Ha de ser el document .odt de LibreOffice (no el PDF ni el Word).");
    const parsed = await readMemory(new Uint8Array(await file.arrayBuffer()));
    const before = SECTIONS;
    set({ step: "Pujant el text i les figures…", total: parsed.figures.length });
    const { id } = await api.uploadTfmMemory({
      filename: file.name,
      saved_at: new Date(file.lastModified).toISOString(),
      sections: parsed.sections,
      figures: parsed.figures.map(({ id: number, caption, section, file: name }) => ({ id: number, caption, section, file: name })),
    });
    for (const figure of parsed.figures) {
      const png = await figurePng(figure).catch(() => { throw new Error(`No puc llegir la imatge de la figura ${figure.id}. Torna-la a inserir com a PNG o JPG.`); });
      await api.putTfmFigure(id, figure.file, png);
      set({ done: state.done + 1 });
    }
    await api.activateTfmMemory(id);
    changed = changedSections(before, parsed.sections);
    setMemory(await api.tfmMemory());
  } catch (reason) {
    set({ step: "", error: (reason as Error).message });
    return;
  }
  set({ step: "" });
  await adapt();
}

export async function switchVersion(id: number | null) {
  if (state.step) return;
  set({ step: "Canviant de versió…", done: 0, total: 0, error: "" });
  try {
    await (id === null ? api.useOriginalTfmMemory() : api.activateTfmMemory(id));
    changed = null;
    setMemory(await api.tfmMemory());
    await loadGlossary("tfm").catch(() => undefined);
    set({ step: "" });
  } catch (reason) {
    set({ step: "", error: (reason as Error).message });
  }
}

// --- adaptar -------------------------------------------------------------------------------

type Item = Record<string, unknown>;
type Changes = Required<MemoryPart["changes"]>;
const CHUNK: Record<string, number> = { decisions: 12, concepts: 10, architectures: 5, glossary: 20 };
const PARALLEL = 3;
const kindOf = (part: string) => part.split("/")[0]!;
const titleOf = (item: Item) => String(item.q ?? item.term ?? item.name ?? "");

/** Els grups de contingut que encara no s'han repassat amb la memòria que val. */
export function pendingParts(memory: UploadedMemory | null): string[] {
  if (!memory) return [];
  const all = [...DECISIONS.map((group) => `decisions/${group.title}`), "concepts", "architectures", "glossary"];
  return all.filter((part) => !memory.derived.some((d) => d.part === part && d.reviewed));
}

/** Repassa un tros; si és massa per a una sola crida, el parteix. */
async function reviewChunk(id: number, part: string, items: Item[], known: string[], extend: boolean, tries = 0): Promise<{ items: unknown[]; changes: Changes }> {
  try {
    return await api.reviewTfmPart(id, { part, items, known, extend });
  } catch (reason) {
    const passing = reason instanceof ApiError && (reason.status === 0 || reason.status === 429 || reason.status >= 500);
    if (!passing || tries >= 3) throw reason;
    await new Promise((resolve) => setTimeout(resolve, 1500 * (tries + 1)));
    if (items.length < 2) return reviewChunk(id, part, items, known, extend, tries + 1);
    const half = Math.ceil(items.length / 2);
    const first = await reviewChunk(id, part, items.slice(0, half), known, false, tries + 1);
    const second = await reviewChunk(id, part, items.slice(half), known, extend, tries + 1);
    return { items: [...first.items, ...second.items], changes: merge([first.changes, second.changes]) };
  }
}

const merge = (all: Changes[]): Changes => ({
  changed: all.flatMap((c) => c.changed), added: all.flatMap((c) => c.added), removed: all.flatMap((c) => c.removed),
});

/** Adapta el contingut pendent. Cada grup es desa quan està sencer: si es talla, continua des d'allà. */
export async function adapt() {
  const memory = state.memory;
  const parts = pendingParts(memory);
  if (!memory || !parts.length || state.step) return;
  set({ step: "Adaptant el contingut a la memòria nova…", done: 0, total: parts.length, error: "" });
  try {
    const glossary = parts.includes("glossary") ? await api.tfmMemoryGlossary() : [];
    const itemsOf = (part: string): Item[] =>
      (part === "concepts" ? CONCEPTS : part === "architectures" ? ARCHITECTURES : part === "glossary" ? glossary
        : DECISIONS.find((group) => `decisions/${group.title}` === part)?.items ?? []) as unknown as Item[];
    const nothing = changed !== null && changed.length === 0; // el text és el mateix: no cal preguntar res al model

    const added = new Set<string>();
    const jobs = parts.map((part) => async () => {
      const items = itemsOf(part);
      const decisions = part.startsWith("decisions/");
      const known = decisions ? DECISIONS.flatMap((group) => group.items.map((item) => item.q)) : items.map(titleOf);
      const size = CHUNK[kindOf(part)]!;
      const results: { items: unknown[]; changes: Changes }[] = [];
      for (let at = 0; !nothing && at < items.length; at += size) {
        results.push(await reviewChunk(memory.id, part, items.slice(at, at + size), known, at + size >= items.length));
      }
      const changes = merge(results.map((r) => r.changes));
      // Dos grups es repassen alhora i poden proposar la mateixa pregunta: es queda la primera.
      const repeated = new Set(changes.added.filter((title) => added.has(title.toLowerCase())));
      changes.added = changes.added.filter((title) => !repeated.has(title));
      if (decisions) changes.added.forEach((title) => added.add(title.toLowerCase()));
      const reviewed = (results.flatMap((r) => r.items) as Item[]).filter((item) => !repeated.has(titleOf(item)));
      await api.saveTfmPart(memory.id, { part, items: nothing ? items : reviewed, changes });
      set({ done: state.done + 1 });
    });
    // La primera crida deixa la memòria a la cau del model; les altres, que ja hi van de tres en tres, surten molt més barates.
    await jobs.shift()?.();
    let failed: unknown = null;
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
      while (jobs.length && !failed) {
        try { await jobs.shift()!(); } catch (reason) { failed = reason; }
      }
    }));
    if (failed) throw failed;
  } catch (reason) {
    set({ error: `L'adaptació s'ha quedat a mitges: ${(reason as Error).message} La memòria nova ja val i el que falta es pot continuar.` });
  }
  // Si mentrestant s'ha canviat de versió en un altre aparell, el servidor diu quina val.
  await api.tfmMemory().then(setMemory).catch(() => undefined);
  await loadGlossary("tfm").catch(() => undefined);
  set({ step: "" });
}
