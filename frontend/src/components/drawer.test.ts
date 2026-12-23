import { describe, expect, it } from "vitest";
import { lastPair, pairAt, selectionCard } from "./drawer";

const turns = [
  { role: "user" as const, text: "q1" }, { role: "assistant" as const, text: "a1" },
  { role: "user" as const, text: "q2 (instruccions)", shown: "q2" }, { role: "assistant" as const, text: "a2" },
];

describe("què es desa al calaix de sastre", () => {
  it("per defecte, només l'última pregunta i la seva resposta", () => {
    expect(lastPair(turns)).toEqual({ q: "q2", a: "a2" });
  });
  it("si l'última pregunta encara no té resposta, la parella d'abans", () => {
    expect(lastPair([...turns, { role: "user", text: "q3" }])).toEqual({ q: "q2", a: "a2" });
    expect(lastPair([{ role: "user", text: "q1" }])).toBeNull();
  });
  it("des d'una resposta concreta, la seva parella", () => {
    expect(pairAt(turns, 1)).toEqual({ q: "q1", a: "a1" });
    expect(pairAt(turns, 2)).toBeNull();
  });
  it("amb text seleccionat, només aquell text", () => {
    expect(selectionCard("  un tros ", turns, null)).toEqual({ q: "un tros", a: "un tros" });
    expect(selectionCard(" ", turns, null)).toBeNull();
  });
});
