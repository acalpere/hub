import { describe, expect, it } from "vitest";
import { readMemory } from "../tfm/odt";
import { pdfSections, readDocx, readText, type Line } from "./readDocument";

/** Un .zip sense comprimir amb aquests fitxers. */
function zip(files: Record<string, string>): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [], index: Uint8Array[] = [];
  let offset = 0;
  const entries = Object.entries(files);
  for (const [name, content] of entries) {
    const n = enc.encode(name), data = enc.encode(content);
    const local = new Uint8Array(30 + n.length), central = new Uint8Array(46 + n.length);
    const l = new DataView(local.buffer), c = new DataView(central.buffer);
    l.setUint32(0, 0x04034b50, true); l.setUint32(18, data.length, true); l.setUint16(26, n.length, true); local.set(n, 30);
    c.setUint32(0, 0x02014b50, true); c.setUint32(20, data.length, true); c.setUint16(28, n.length, true); c.setUint32(42, offset, true); central.set(n, 46);
    parts.push(local, data); index.push(central); offset += local.length + data.length;
  }
  const end = new Uint8Array(22), e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(10, entries.length, true); e.setUint32(16, offset, true);
  const all = [...parts, ...index, end], out = new Uint8Array(all.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const p of all) { out.set(p, at); at += p.length; }
  return out;
}

const NS = ["office", "text", "table", "draw", "style", "fo", "xlink", "svg"].map((p) => `xmlns:${p}="urn:${p}"`).join(" ");
const odt = (body: string) => zip({
  "content.xml": `<office:document-content ${NS}><office:automatic-styles><style:style style:name="B" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style></office:automatic-styles><office:body><office:text>${body}</office:text></office:body></office:document-content>`,
  "Pictures/a.png": "png",
});

describe("la memòria en .odt", () => {
  it("en treu apartats, taules, llistes i figures", async () => {
    const { sections, figures } = await readMemory(odt(`
      <text:table-of-content><text:p>5. Resultats 12</text:p></text:table-of-content>
      <text:p>Portada</text:p>
      <text:h text:outline-level="1">5. Resultats</text:h>
      <text:h text:outline-level="2">5.1 Mètrica</text:h>
      <text:p>El <text:span text:style-name="B">F1 </text:span>és<text:s/>0,9.<office:annotation><text:p>comentari</text:p></office:annotation></text:p>
      <table:table><table:table-row><table:table-cell><text:p>Sistema</text:p></table:table-cell><table:table-cell><text:p>F1</text:p></table:table-cell></table:table-row></table:table>
      <text:list><text:list-item><text:p>un</text:p></text:list-item><text:list-item><text:p>dos</text:p></text:list-item></text:list>
      <text:p><draw:frame><draw:image xlink:href="Pictures/a.png"/></draw:frame></text:p><text:p>Figura 5.1: La corba.</text:p>`));
    expect(sections.map(({ slug, parent, level }) => [slug, parent, level])).toEqual([["5-resultats", null, 1], ["5-1-metrica", "5-resultats", 2]]);
    expect(sections[1]!.text).toBe("El **F1** és 0,9.\n\n- Sistema · F1\n\n- un\n- dos\n\nFigura 5.1: La corba.");
    expect(figures).toMatchObject([{ id: "5.1", caption: "Figura 5.1: La corba.", section: "5-1-metrica", file: "figura-5-1.png" }]);
  });

  it("avisa si no hi ha títols o no és un .odt", async () => {
    await expect(readMemory(odt("<text:p>Hola</text:p>"))).rejects.toThrow("cap títol");
    await expect(readMemory(new Uint8Array(50))).rejects.toThrow("no és un document .odt");
    expect((await readMemory(odt("<text:p>Hola</text:p>"), "Apunts")).sections).toMatchObject([{ title: "Apunts", text: "Hola" }]);
  });
});

describe("documents de l'assistent", () => {
  it("Markdown: cada títol és un apartat", () => {
    expect(readText("intro\n# U\na\n## Dos ##\nb", "Doc")).toEqual([{ title: "Doc", text: "intro\n" }, { title: "U", text: "a\n" }, { title: "Dos", text: "b\n" }]);
  });

  it("Word: títols, llistes i taules", async () => {
    const p = (text: string, style = "") => `<w:p><w:pPr>${style && `<w:pStyle w:val="${style}"/>`}</w:pPr><w:r><w:t>${text}</w:t></w:r></w:p>`;
    const sections = await readDocx(zip({
      "word/styles.xml": `<w:styles xmlns:w="w"><w:style w:styleId="Ttulo1"><w:name w:val="heading 1"/></w:style></w:styles>`,
      "word/document.xml": `<w:document xmlns:w="w"><w:body>${p("Inici")}${p("Capítol", "Ttulo1")}${p("Text")}<w:tbl><w:tr><w:tc>${p("a")}</w:tc><w:tc>${p("b")}</w:tc></w:tr></w:tbl></w:body></w:document>`,
    }), "Doc");
    expect(sections).toEqual([{ title: "Doc", text: "Inici\n\n" }, { title: "Capítol", text: "Text\n\n- a · b\n\n" }]);
  });

  it("PDF: títols per la mida de la lletra, i sense capçaleres repetides", () => {
    const lines: Line[] = [];
    for (let page = 1; page <= 10; page++) {
      lines.push({ text: `BOE pàgina ${page}`, size: 8, page });
      if (page === 1 || page === 8) lines.push({ text: `Títol ${page === 1 ? "primer" : "segon"}`, size: 14, page });
      lines.push({ text: "Una línia de text que con-", size: 10, page }, { text: `tinua i acaba ${"abcdefghij"[page]}.`, size: 10, page });
    }
    const sections = pdfSections(lines);
    expect(sections.map((s) => s.title)).toEqual(["Títol primer", "Títol primer (pàg. 5)", "Títol segon"]);
    expect(sections[0]!.text.split("\n")[0]).toBe("Una línia de text que continua i acaba b.");
    expect(JSON.stringify(sections)).not.toContain("BOE");
  });
});
