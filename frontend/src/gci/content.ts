import knowledge from "./knowledge.json";

export interface GciSource {
  id: string;
  kind: string;
  title: string;
  description: string;
  url: string;
  official: boolean;
}

export interface GciTopic {
  slug: string;
  number: number;
  title: string;
  summary: string;
  subtopics: string[];
  source_ids: string[];
}

export interface GciBlock {
  slug: string;
  number: number;
  title: string;
  description: string;
  topics: GciTopic[];
}

export const META = knowledge;
export const BLOCKS = knowledge.blocks as GciBlock[];
export const SOURCES = knowledge.sources as GciSource[];
export const TOPICS = BLOCKS.flatMap((block) => block.topics);
export const EXAMS = knowledge.exams
  .map((id) => SOURCES.find((source) => source.id === id))
  .filter((source): source is GciSource => Boolean(source));

export const topicBySlug = (slug: string) => TOPICS.find((topic) => topic.slug === slug);
export const blockForTopic = (slug: string) => BLOCKS.find((block) => block.topics.some((topic) => topic.slug === slug));
export const sourcesForTopic = (topic: GciTopic) => topic.source_ids
  .map((id) => SOURCES.find((source) => source.id === id))
  .filter((source): source is GciSource => Boolean(source));

export const QUIZ_TOPICS = [
  "Visió global del programa GSI A2 2026",
  ...BLOCKS.map((block) => `Bloc ${block.number} · ${block.title}`),
  ...BLOCKS.flatMap((block) => block.topics.map((topic) => `Bloc ${block.number} · Tema ${topic.number} · ${topic.title}`)),
];
