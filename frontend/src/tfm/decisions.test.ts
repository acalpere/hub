import { describe, expect, it } from "vitest";
import { sectionBySlug } from "./content";
import { DECISIONS } from "./decisions";

const all = DECISIONS.flatMap((group) => group.items);

describe("decisions del TFM", () => {
  it("cada decisió remet a un apartat que existeix a la memòria", () => {
    expect(all.filter((decision) => !sectionBySlug(decision.section)).map((decision) => decision.section)).toEqual([]);
  });

  it("les preguntes no es repeteixen i les respostes són curtes", () => {
    expect(new Set(all.map((decision) => decision.q)).size).toBe(all.length);
    expect(all.filter((decision) => decision.a.length > 320).map((decision) => decision.q)).toEqual([]);
  });
});
