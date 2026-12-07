import { B1 } from "./b1";
import { B2 } from "./b2";
import { B3 } from "./b3";
import { B4 } from "./b4";
import type { TopicSummary } from "./types";

export type { PartSummary, TopicSummary } from "./types";

/** Resums d'estudi de tots els temes, per slug (b1-t1…b4-t16). */
export const SUMMARIES: Record<string, TopicSummary> = { ...B1, ...B2, ...B3, ...B4 };

export const summaryFor = (slug: string): TopicSummary | undefined => SUMMARIES[slug];
