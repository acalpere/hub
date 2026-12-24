import knowledge from "./knowledge.json";
import { DECISIONS as BASE_DECISIONS, type Decision, type DecisionGroup } from "./decisions";
import type { TfmFigure } from "./Figures";

export interface TfmSection {
  slug: string;
  title: string;
  level: number;
  parent: string | null;
  text: string;
}

export interface TfmConcept {
  slug: string;
  name: string;
  category: string;
  tagline: string;
  query: string;
}

export interface TfmArchitecture {
  slug: string;
  name: string;
  tagline: string;
  query: string;
  flow: string[];
}

export interface TfmKnowledge {
  title: string; subtitle: string; source: string; source_updated_at: string; imported_at: string;
  sections: TfmSection[]; figures?: TfmFigure[];
}
export interface MemoryPart {
  part: string; items: unknown[]; reviewed: boolean;
  changes: { changed?: string[]; added?: string[]; removed?: string[] };
}
/** Una memòria pujada des de la web, amb el contingut que s'hi ha adaptat. */
export interface UploadedMemory { id: number; knowledge: TfmKnowledge; derived: MemoryPart[] }

// La memòria que val ara. Comença sent la que porta l'aplicació i `useMemory` la canvia per la que s'hagi pujat:
// per això són `let`, i qui les importa sempre veu el valor actual.
const BASE = knowledge as TfmKnowledge;
export let META: TfmKnowledge = BASE;
export let SECTIONS: TfmSection[] = META.sections;
export let CHAPTERS = SECTIONS.filter((section) => section.level === 1);

const unnumbered = (slug: string) => slug.replace(/^(?:\d+-)+(?=[a-z])/, "");
/** Si l'apartat ha canviat de número (3.7 → 3.6), també el troba pel títol. */
export const sectionBySlug = (slug: string) =>
  SECTIONS.find((section) => section.slug === slug) ?? SECTIONS.find((section) => unnumbered(section.slug) === unnumbered(slug));
export const childrenOf = (slug: string) => SECTIONS.filter((section) => section.parent === slug);

const BASE_CONCEPTS: TfmConcept[] = [
  { slug: "p1", name: "P1 · Extracció de requisits", category: "Problemes", tagline: "Convertir les bases en onze camps estructurats i avaluables.", query: "P1 extracció automàtica requisits esquema onze camps" },
  { slug: "p2", name: "P2 · Recomanació", category: "Problemes", tagline: "Ordenar concursos rellevants amb els mateixos filtres d'elegibilitat.", query: "P2 recomanació recuperació consultes filtres elegibilitat" },
  { slug: "corpus", name: "Corpus i particions", category: "Dades", tagline: "Procedència, neteja, duplicats i separació train/validation/test.", query: "corpus dades neteja deduplicació particions train validació prova" },
  { slug: "gold", name: "Anotació gold", category: "Dades", tagline: "Preanotació, revisió manual i evidència literal.", query: "anotació gold preanotació revisió manual evidència" },
  { slug: "tfidf", name: "TF-IDF i models lineals", category: "P1", tagline: "Baseline supervisat clàssic, ràpid i interpretable.", query: "TF-IDF M1 classificador lineal resultats" },
  { slug: "e5", name: "Embeddings multilingual-E5", category: "P1", tagline: "Representació semàntica multilingüe usada a extracció i recuperació.", query: "multilingual E5 embeddings M2 cerca densa" },
  { slug: "bedrock", name: "Claude a Amazon Bedrock", category: "P1", tagline: "Preanotació i model generatiu de referència M3.", query: "Claude Haiku Amazon Bedrock M3 preanotació cost" },
  { slug: "bm25", name: "BM25", category: "P2", tagline: "Baseline lèxic de recuperació que continua sent difícil de superar.", query: "BM25 S0 recuperació resultats NDCG" },
  { slug: "dense", name: "Cerca densa", category: "P2", tagline: "Recuperació per similitud entre embeddings de consultes i bases.", query: "cerca densa S1 embeddings recuperació" },
  { slug: "hybrid", name: "Cerca híbrida i RRF", category: "P2", tagline: "Fusió dels rànquings lèxic i dens.", query: "cerca híbrida S2 fusió rànquings RRF" },
  { slug: "f1", name: "F1 macro", category: "Mètriques", tagline: "Mètrica principal de P1 per donar pes a tots els camps.", query: "F1 macro mètrica P1 resultats H1" },
  { slug: "ndcg", name: "NDCG@5", category: "Mètriques", tagline: "Mètrica principal de P2 sensible a l'ordre i la rellevància.", query: "NDCG@5 mètrica P2 H2 resultats" },
  { slug: "bootstrap", name: "Bootstrap aparellat", category: "Mètriques", tagline: "Intervals de confiança de les diferències entre sistemes.", query: "bootstrap aparellat interval confiança hipòtesi" },
  { slug: "mcnemar", name: "McNemar i Wilcoxon", category: "Mètriques", tagline: "Contrastos complementaris per errors i rànquings.", query: "McNemar Wilcoxon contrast significació" },
  { slug: "data-lake", name: "Data lake", category: "Arquitectura AWS", tagline: "S3, Parquet, Glue Data Catalog i Athena amb traçabilitat.", query: "data lake S3 Parquet Glue Data Catalog Athena" },
  { slug: "redshift", name: "Athena o Redshift", category: "Arquitectura AWS", tagline: "Per què el TFM usa Athena i quan tindria sentit Redshift.", query: "Athena Redshift comparació arquitectura cost" },
  { slug: "terraform", name: "Terraform i CI/CD", category: "Arquitectura AWS", tagline: "Infraestructura reproduïble i desplegament amb GitHub Actions.", query: "Terraform GitHub Actions OIDC reproduïble infraestructura" },
  { slug: "error-propagation", name: "Propagació d'errors", category: "Resultats", tagline: "Com els errors de P1 afecten els resultats finals de P2.", query: "propagació errors P1 P2 filtres predits incompatibles" },
  { slug: "limitations", name: "Limitacions", category: "Defensa", tagline: "Abast, mida del corpus, validesa i generalització.", query: "limitacions dades models validesa generalització" },
  { slug: "findings", name: "Troballes i conclusions", category: "Defensa", tagline: "Què s'ha après i com es responen H1, H2 i els objectius.", query: "troballes conclusions H1 H2 objectius resultats" },
];

const BASE_ARCHITECTURES: TfmArchitecture[] = [
  { slug: "flux-experimental", name: "Flux experimental complet", tagline: "De les fonts a les conclusions, sense fuites entre particions.", query: "disseny experimental dades P1 P2 avaluació comuna", flow: ["Obtenció i versionat del corpus", "Neteja, deduplicació i particions", "P1: extracció i avaluació", "P2: recuperació i avaluació", "Propagació d'errors i conclusions"] },
  { slug: "plataforma-aws", name: "Plataforma de dades a AWS", tagline: "Data lake serverless, traçable i reproduïble.", query: "plataforma arquitectura AWS S3 Parquet Glue Athena Terraform", flow: ["Bases i artefactes cap a S3", "Formats Parquet i particions", "Catàleg amb AWS Glue", "Consultes amb Athena", "Desplegament reproduïble amb Terraform i CI/CD"] },
  { slug: "pipeline-p1", name: "Pipeline P1", tagline: "Cinc sistemes comparats sota el mateix protocol.", query: "P1 sistemes B0 B1 M1 M2 M3 protocol", flow: ["Text net de les bases", "Esquema d'onze camps", "Baselines, TF-IDF, E5 i LLM", "Validació i selecció", "Prova, F1 macro i anàlisi d'errors"] },
  { slug: "pipeline-p2", name: "Pipeline P2", tagline: "BM25, cerca densa i híbrida amb filtres comuns.", query: "P2 sistemes S0 S1 S2 filtres NDCG", flow: ["Consulta en llenguatge natural", "Filtres d'elegibilitat", "Rànquing BM25 i dens", "Fusió híbrida", "NDCG@5, contrast i errors"] },
  { slug: "integrat", name: "Experiment integrat P1 → P2", tagline: "Mesura el cost real dels requisits extrets incorrectament.", query: "experiment integrat propagació errors filtres gold predits", flow: ["Executar P2 amb requisits gold", "Substituir-los pels requisits predits", "Comparar rellevància i incompatibilitats", "Quantificar la degradació", "Interpretar l'impacte per a l'usuari"] },
];

export let CONCEPTS = BASE_CONCEPTS;
export let ARCHITECTURES = BASE_ARCHITECTURES;
export let DECISIONS: DecisionGroup[] = BASE_DECISIONS;

export const conceptBySlug = (slug: string) => CONCEPTS.find((concept) => concept.slug === slug);
export const architectureBySlug = (slug: string) => ARCHITECTURES.find((architecture) => architecture.slug === slug);

const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function relatedSections(query: string, limit = 5): TfmSection[] {
  const words = norm(query).split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  return SECTIONS.map((section) => {
    const title = norm(section.title);
    const body = norm(section.text);
    const score = words.reduce((sum, word) => sum + (title.includes(word) ? 5 : 0) + (body.includes(word) ? 1 : 0), 0);
    return { section, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).slice(0, limit).map(({ section }) => section);
}

const quizTopics = () => [
  ...CONCEPTS.map((concept) => concept.name),
  ...ARCHITECTURES.map((architecture) => architecture.name),
  ...CHAPTERS.filter((chapter) => /^\d+\./.test(chapter.title)).map((chapter) => chapter.title),
];
export let QUIZ_TOPICS = quizTopics();

/** Id de la memòria pujada que val ara; null si és la que porta l'aplicació. */
export let MEMORY_ID: number | null = null;

export function applyMemory(memory: UploadedMemory | null) {
  const items = <T,>(part: string) => memory?.derived.find((d) => d.part === part)?.items as T[] | undefined;
  MEMORY_ID = memory?.id ?? null;
  META = memory?.knowledge ?? BASE;
  SECTIONS = META.sections;
  CHAPTERS = SECTIONS.filter((section) => section.level === 1);
  CONCEPTS = items<TfmConcept>("concepts") ?? BASE_CONCEPTS;
  ARCHITECTURES = items<TfmArchitecture>("architectures") ?? BASE_ARCHITECTURES;
  DECISIONS = BASE_DECISIONS.map((group) => ({ ...group, items: items<Decision>(`decisions/${group.title}`) ?? group.items }));
  QUIZ_TOPICS = quizTopics();
}
