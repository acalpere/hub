import { describe, expect, it } from "vitest";
import { TOPICS } from "./content";
import { SUMMARIES, summaryFor } from "./summaries";
import { LAWS } from "./normes";

describe("resums del temari", () => {
  it("cada tema té un resum amb un apartat per cada punt del programa", () => {
    for (const topic of TOPICS) {
      const summary = summaryFor(topic.slug);
      expect(summary, topic.slug).toBeDefined();
      expect(summary!.idea.length, topic.slug).toBeGreaterThan(40);
      expect(summary!.parts.length, topic.slug).toBe(topic.subtopics.length);
      for (const part of summary!.parts) expect(part.points.length, topic.slug).toBeGreaterThan(0);
    }
  });

  it("no hi ha resums de temes que no existeixen", () => {
    const slugs = new Set(TOPICS.map((topic) => topic.slug));
    expect(Object.keys(SUMMARIES).filter((slug) => !slugs.has(slug))).toEqual([]);
  });

  it("les referències apunten a normes del catàleg", () => {
    const laws = new Set(LAWS.map((law) => law.slug));
    for (const summary of Object.values(SUMMARIES)) for (const part of summary.parts) for (const ref of part.refs ?? []) expect(laws.has(ref.law), ref.law).toBe(true);
  });
});
