import catalog from "./normes.json";

export interface LawInfo {
  slug: string;
  short: string;
  title: string;
  group: string;
  source: "boe" | "eurlex";
  id: string;
}

export interface LawParagraph { c: string; t: string }
export type LawBlock =
  | { id: string; kind: "heading"; title: string; level: number }
  | { id: string; kind: "article" | "section"; num?: string; title: string; paras: LawParagraph[] };

export interface LawText {
  slug: string;
  title: string;
  short: string;
  url: string;
  fetchedAt: string;
  blocks: LawBlock[];
}

export const LAWS = catalog as LawInfo[];
export const LAW_GROUPS = [...new Set(LAWS.map((law) => law.group))];

export function lawBySlug(slug: string) {
  return LAWS.find((law) => law.slug === slug);
}

export function officialUrl(law: LawInfo, article?: string) {
  if (law.source === "boe") {
    const anchor = article ? `#a${article.replace(/\s+/g, "")}` : "";
    return `https://www.boe.es/buscar/act.php?id=${law.id}${anchor}`;
  }
  return `https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:${law.id}`;
}

const cache = new Map<string, Promise<LawText | null>>();

/** Text desat per scripts/fetch-gci-normes.mjs; null si encara no s'ha descarregat. */
export function loadLaw(slug: string): Promise<LawText | null> {
  let pending = cache.get(slug);
  if (!pending) {
    pending = fetch(`/gci/normes/${slug}.json`)
      .then(async (response) => {
        if (!response.ok || !(response.headers.get("content-type") ?? "").includes("json")) return null;
        return (await response.json()) as LawText;
      })
      .catch(() => null);
    pending.then((value) => { if (!value) cache.delete(slug); });
    cache.set(slug, pending);
  }
  return pending;
}

/** Referència a uns articles concrets d'una norma. */
export interface LawRef { law: string; articles: string[]; label?: string }

export function refLabel(ref: LawRef) {
  const law = lawBySlug(ref.law);
  if (ref.label) return ref.label;
  const arts = ref.articles.length === 1 ? `art. ${ref.articles[0]}` : `arts. ${ref.articles.join(", ")}`;
  return `${law?.short ?? ref.law} ${arts}`;
}

/** Articles que resolen cada pregunta del qüestionari oficial, quan la resposta és literal a la norma. */
export const QUESTION_REFS: Record<string, LawRef[]> = {
  "main-1": [{ law: "constitucio", articles: ["62", "63", "94"] }],
  "main-2": [{ law: "constitucio", articles: ["53", "28", "43", "47", "33"] }],
  "main-3": [{ law: "constitucio", articles: ["68"] }],
  "main-4": [{ law: "constitucio", articles: ["155"] }],
  "main-5": [{ law: "constitucio", articles: ["97"] }],
  "main-6": [{ law: "constitucio", articles: ["111", "112", "113", "76"] }],
  "main-7": [{ law: "transparencia", articles: ["20"] }],
  "main-8": [{ law: "transparencia", articles: ["12", "17"] }],
  "main-9": [{ law: "igualtat", articles: ["45"] }],
  "main-10": [{ law: "trans-lgtbi", articles: ["43", "44"] }],
  "main-11": [{ law: "eidas", articles: ["25", "3"] }],
  "main-13": [{ law: "rgpd", articles: ["33", "34"] }],
  "main-14": [{ law: "lpac", articles: ["21"] }],
  "main-15": [{ law: "lpac", articles: ["85"] }],
  "main-18": [{ law: "administracio-digital", articles: ["9"] }],
  "main-70": [{ law: "accessibilitat", articles: ["15"] }],
  "main-72": [{ law: "accessibilitat", articles: ["5"] }],
  "reserve-1": [{ law: "decada-digital", articles: ["2"] }],
};

/** Normes a destacar a la pàgina de documentació, amb el que convé revisar. */
export const FEATURED_LAWS: { slug: string; focus: string[]; topicSlugs: string[] }[] = [
  { slug: "constitucio", focus: ["Drets i deures fonamentals (arts. 14-38) i garanties (art. 53)", "La Corona i les funcions del Rei (arts. 56-65)", "Corts Generals, Govern i relacions entre ambdós (arts. 66-116)", "Organització territorial i art. 155"], topicSlugs: ["b1-t1", "b1-t2", "b1-t3"] },
  { slug: "estatut", focus: ["Títol preliminar i drets, deures i principis rectors", "Institucions de la Generalitat", "Competències i relacions amb l'Estat"], topicSlugs: [] },
  { slug: "lpac", focus: ["Interessats, capacitat i representació", "Terminis, obligació de resoldre i silenci (arts. 21-25)", "Notificacions electròniques (arts. 40-46)", "Procediment sancionador (arts. 85 i 89-90)"], topicSlugs: ["b1-t8"] },
  { slug: "lrjsp", focus: ["Principis i competència", "Funcionament electrònic del sector públic (arts. 38-46)", "Convenis i relacions interadministratives"], topicSlugs: ["b1-t8", "b1-t10"] },
  { slug: "transparencia", focus: ["Publicitat activa (arts. 5-8)", "Dret d'accés: sol·licitud sense motivar (art. 17)", "Resolució en un mes i silenci desestimatori (art. 20)"], topicSlugs: ["b1-t4"] },
  { slug: "rgpd", focus: ["Principis (art. 5) i base jurídica (art. 6)", "Drets de l'interessat (arts. 15-22)", "Violacions de seguretat: 72 hores (arts. 33-34)", "Delegat de protecció de dades (arts. 37-39)"], topicSlugs: ["b1-t7"] },
  { slug: "lopdgdd", focus: ["Adaptació espanyola del RGPD", "Drets digitals (Títol X)"], topicSlugs: ["b1-t7"] },
  { slug: "eidas", focus: ["Efectes jurídics de les signatures (art. 25)", "Serveis de confiança qualificats", "Definicions (art. 3)"], topicSlugs: ["b1-t6"] },
  { slug: "ens", focus: ["Principis bàsics i requisits mínims", "Categories de seguretat", "Annex II: mesures de seguretat"], topicSlugs: ["b1-t9", "b2-t11", "b2-t13"] },
  { slug: "accessibilitat", focus: ["Requisits d'accessibilitat (art. 5)", "Declaració d'accessibilitat (art. 15)", "Queixes i reclamacions"], topicSlugs: ["b3-t14"] },
];
