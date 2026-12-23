import { describe, expect, it } from "vitest";
import { asTerm, byLetter, findTerm, glossaryOf, searchTerms, termKey } from "./store";

const t = (term: string, aliases: string[] = [], meaning = "") => ({ term, aliases, meaning });
const terms = [t("NDCG@5", ["NDCG"]), t("BM25", ["Best Matching 25"], "Cerca lèxica."), t("Àlgebra"), t("Zero-shot"), t("Anotació"), t("3-2-1"), t("@firma")];

describe("glossari", () => {
  it("troba un terme que ja hi és, escrit d'una altra manera", () => {
    expect(findTerm(terms, "ndcg@5")?.term).toBe("NDCG@5");
    expect(findTerm(terms, "best matching 25")?.term).toBe("BM25");
    expect(findTerm(terms, "zero shot")?.term).toBe("Zero-shot");
    expect(findTerm(terms, "NDCG@10")).toBeUndefined();
    expect(findTerm(terms, " . ")).toBeUndefined();
    expect(termKey("C#")).not.toBe(termKey("C"));
  });
  it("neteja el text seleccionat", () => {
    expect(asTerm(" «NDCG@5», ")).toBe("NDCG@5");
    expect(asTerm("(RRF)")).toBe("RRF");
    expect(asTerm("RRF)")).toBe("RRF");
    expect(asTerm("fusió per rang (RRF)")).toBe("fusió per rang (RRF)");
    expect(asTerm("cerca\n  densa.")).toBe("cerca densa");
  });
  it("ordena alfabèticament, sense comptar accents", () => {
    expect(byLetter(terms).map(([letter, list]) => [letter, list.map((x) => x.term)])).toEqual([
      ["0-9", ["3-2-1"]], ["A", ["Àlgebra", "Anotació"]], ["B", ["BM25"]], ["F", ["@firma"]], ["N", ["NDCG@5"]], ["Z", ["Zero-shot"]],
    ]);
  });
  it("cerca també dins l'explicació", () => {
    expect(searchTerms(terms, "lexica").map((x) => x.term)).toEqual(["BM25"]);
  });
  it("sap de quina app és la pàgina", () => {
    expect(glossaryOf("/tfm/repas")).toBe("tfm");
    expect(glossaryOf("/cyrano")).toBeNull();
  });
});
