import { expect, test } from "vitest";
import { parse } from "./RichText";

test("el que és de fora i el que cal revisar van en requadres a part", () => {
  const blocks = parse("BM25 guanya. (TFM, apartat 6.5)\n\n> De fora: també es fa servir en cercadors.\n> - Lucene\n> **Revisa-ho al TFM:** a l'apartat 6.5 falta la data.\n\nMés text.");
  expect(blocks).toEqual([
    { kind: "p", text: "BM25 guanya. (TFM, apartat 6.5)" },
    { kind: "note", tone: "extern", label: "De fora", blocks: [{ kind: "p", text: "també es fa servir en cercadors." }, { kind: "li", text: "Lucene" }] },
    { kind: "note", tone: "revise", label: "Revisa-ho al TFM", blocks: [{ kind: "p", text: "a l'apartat 6.5 falta la data." }] },
    { kind: "p", text: "Més text." },
  ]);
});

test("una etiqueta sola en una línia també val, i una cita sense etiqueta és una cita", () => {
  expect(parse("> **De fora**\n> Hola")).toEqual([{ kind: "note", tone: "extern", label: "De fora", blocks: [{ kind: "p", text: "Hola" }] }]);
  expect(parse("> De fora: **molt** clar")).toEqual([{ kind: "note", tone: "extern", label: "De fora", blocks: [{ kind: "p", text: "**molt** clar" }] }]);
  expect(parse("> Hola")).toEqual([{ kind: "note", tone: "quote", label: "", blocks: [{ kind: "p", text: "Hola" }] }]);
});

test("títols, codi i una frase amb dues negretes", () => {
  expect(parse("**Com funciona**\n---\n```\nSELECT 1\n```\n**A** i **B**")).toEqual([
    { kind: "title", text: "Com funciona" }, { kind: "code", text: "SELECT 1" }, { kind: "p", text: "**A** i **B**" },
  ]);
});
