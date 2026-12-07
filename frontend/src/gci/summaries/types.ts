import type { LawRef } from "../normes";

/** Resum d'estudi d'un punt del temari: idees clau i, si n'hi ha, articles per llegir-les a la norma. */
export interface PartSummary {
  points: string[];
  refs?: LawRef[];
}

/** Resum d'un tema: la idea general i un resum per a cada subtema, en el mateix ordre que `subtopics`. */
export interface TopicSummary {
  idea: string;
  parts: PartSummary[];
}
