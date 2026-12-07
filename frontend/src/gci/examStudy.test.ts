import { describe, expect, it } from "vitest";
import { OFFICIAL_QUESTIONS, QUESTIONS_BY_TOPIC, explanationFor } from "./examStudy";

describe("qüestionari oficial GSI", () => {
  it("conté les 100 preguntes i les 5 de reserva", () => {
    expect(OFFICIAL_QUESTIONS).toHaveLength(105);
    expect(OFFICIAL_QUESTIONS.filter((question) => question.reserve)).toHaveLength(5);
  });

  it("respecta les respostes i anul·lacions de la plantilla definitiva", () => {
    expect(OFFICIAL_QUESTIONS.find((question) => question.id === "main-1")?.correct).toBe("d");
    expect(OFFICIAL_QUESTIONS.find((question) => question.id === "main-100")?.correct).toBe("a");
    expect(OFFICIAL_QUESTIONS.filter((question) => question.correct === null).map((question) => question.number)).toEqual([32, 33, 89]);
  });

  it("assigna totes les preguntes a un tema i explica totes les opcions", () => {
    expect(QUESTIONS_BY_TOPIC.flatMap((group) => group.questions)).toHaveLength(105);
    for (const question of OFFICIAL_QUESTIONS) {
      expect(question.options).toHaveLength(4);
      for (const option of question.options) {
        const explanation = explanationFor(question, option);
        expect(explanation.length).toBeGreaterThan(100);
        expect(explanation).not.toContain("undefined");
      }
    }
  });
});
