import { useEffect, useSyncExternalStore } from "react";
import { ApiError, api, type GlossaryTerm } from "../api";

/**
 * Glossari de cada app d'estudi: el comparteixen la portada, la pàgina del glossari i la barra de selecció.
 * Una app nova només s'ha d'afegir aquí i a SECTIONS del servidor (domain/glossary.py).
 */
export const GLOSSARIES = { tfm: "TFM", aws: "AWS", gci: "GSI", phrasal: "Phrasal verbs", prepositions: "Preposicions" } as const;
export type GlossarySection = keyof typeof GLOSSARIES;

export const MAX_TERM = 80; // com el servidor

/** L'app d'estudi de la pàgina oberta (/tfm/repas → «tfm»), si en té, de glossari. */
export function glossaryOf(pathname: string): GlossarySection | null {
  const section = pathname.startsWith("/angles/preposicions") ? "prepositions" : (pathname.split("/")[1] ?? "");
  return section in GLOSSARIES ? (section as GlossarySection) : null;
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Clau per comparar termes, igual que `term_key` del servidor: «NDCG@5» i «ndcg@5» són el mateix. */
export const termKey = (text: string) => plain(text).replace(/[^\p{L}\p{N}@#+]/gu, "");

/** El text seleccionat com a terme: sense espais de més ni la puntuació que s'hagi agafat a les vores. */
export function asTerm(text: string): string {
  const term = text.replace(/\s+/g, " ").replace(/^[\s«»"“”'‘’,;:!?¿¡…–—-]+|[\s«»"“”'‘’.,;:!?¿¡…–—-]+$/g, "");
  const open = term.includes("("), close = term.includes(")");
  return open === close ? term.replace(/^\(([^()]*)\)$/, "$1") : term.replace(/^\(|\)$/g, "").trim();
}

export function findTerm(terms: GlossaryTerm[], text: string): GlossaryTerm | undefined {
  const key = termKey(text);
  return key ? terms.find((t) => [t.term, ...t.aliases].some((name) => termKey(name) === key)) : undefined;
}

/** Cerca pel terme, les seves variants o l'explicació. */
export function searchTerms(terms: GlossaryTerm[], query: string): GlossaryTerm[] {
  const q = plain(query.trim());
  return q ? terms.filter((t) => plain([t.term, ...t.aliases, t.meaning].join(" ")).includes(q)) : terms;
}

const order = new Intl.Collator("ca", { sensitivity: "base", numeric: true, ignorePunctuation: true });
const letterOf = (term: string) => {
  const first = plain(term).match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "#";
  return /\d/.test(first) ? "0-9" : first;
};

/** Per ordre alfabètic i agrupats per lletra. */
export function byLetter(terms: GlossaryTerm[]): [string, GlossaryTerm[]][] {
  const groups = new Map<string, GlossaryTerm[]>();
  for (const term of [...terms].sort((a, b) => order.compare(a.term, b.term))) {
    const letter = letterOf(term.term);
    groups.set(letter, [...(groups.get(letter) ?? []), term]);
  }
  return [...groups].sort(([a], [b]) => order.compare(a, b));
}

// --- estat compartit -----------------------------------------------------------------------

const lists: Partial<Record<GlossarySection, GlossaryTerm[]>> = {};
const listeners = new Set<() => void>();
function set(section: GlossarySection, terms: GlossaryTerm[]) {
  lists[section] = terms;
  listeners.forEach((notify) => notify());
}
const subscribe = (notify: () => void) => { listeners.add(notify); return () => void listeners.delete(notify); };

export async function loadGlossary(section: GlossarySection) {
  set(section, await api.glossary(section));
}

/** Els termes de la secció; `null` mentre no han arribat. */
export function useGlossary(section: GlossarySection | null): GlossaryTerm[] | null {
  const terms = useSyncExternalStore(subscribe, () => (section && lists[section]) || null);
  useEffect(() => { if (section) loadGlossary(section).catch(() => undefined); }, [section]);
  return terms;
}

const put = (section: GlossarySection, term: GlossaryTerm) =>
  set(section, [...(lists[section] ?? []).filter((t) => termKey(t.term) !== termKey(term.term)), term]);

/** Afegeix un terme; sense `meaning`, l'explicació breu l'escriu el tutor. */
export async function addTerm(section: GlossarySection, term: string, extra: { meaning?: string; context?: string } = {}): Promise<GlossaryTerm> {
  try {
    const added = await api.addGlossaryTerm(section, { term, ...extra });
    put(section, added);
    return added;
  } catch (reason) {
    // Afegit des d'un altre aparell: la llista d'aquí era antiga.
    if (reason instanceof ApiError && reason.status === 409) await loadGlossary(section).catch(() => undefined);
    throw reason;
  }
}

/** Canvia l'explicació; buida, la torna a escriure el tutor. */
export async function setMeaning(section: GlossarySection, term: GlossaryTerm, meaning: string) {
  put(section, { ...(await api.updateGlossaryTerm(section, term.term, meaning)), aliases: term.aliases });
}

export async function removeTerm(section: GlossarySection, term: GlossaryTerm) {
  await api.removeGlossaryTerm(section, term.term);
  set(section, (lists[section] ?? []).filter((t) => t !== term && t.term !== term.term));
}
