import { describe, expect, it } from "vitest";
import { BLOCKS, EXAMS, SOURCES, TOPICS, topicBySlug } from "./content";

describe("contingut GCI", () => {
  it("inclou el programa complet de 58 temes en quatre blocs", () => {
    expect(BLOCKS.map((block) => block.topics.length)).toEqual([10, 17, 15, 16]);
    expect(TOPICS).toHaveLength(58);
    expect(topicBySlug("b4-t12")?.title).toContain("Seguretat en xarxes");
  });

  it("inclou els documents d'examen oficials de l'INAP", () => {
    expect(EXAMS).toHaveLength(4);
    expect(EXAMS.every((exam) => exam.official)).toBe(true);
    expect(SOURCES.find((source) => source.id === "inap-test-2026")?.url).toContain(
      "Cuestionario-GSI-L%201ej.pdf",
    );
  });
});
