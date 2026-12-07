import { describe, expect, it } from "vitest";
// @ts-expect-error mòdul .mjs sense tipus, compartit amb l'script de descàrrega
import { articleNumber, parseBoeConsolidated, parseEurLex } from "../../../scripts/gci-normes-parse.mjs";

const BOE = `<?xml version="1.0" encoding="utf-8"?><response><status><code>200</code></status><data><texto>
<bloque id="no" tipo="nota_inicial" titulo="nota"><version id_norma="X" fecha_publicacion="19781229"><p class="parrafo">Nota</p></version></bloque>
<bloque id="pr" tipo="preambulo" titulo="[preambulo]"><version id_norma="X" fecha_publicacion="19781229"><p class="parrafo">La Nación española, deseando establecer la justicia &amp; la libertad…</p></version></bloque>
<bloque id="ti" tipo="encabezado" titulo="TÍTULO II"><version id_norma="X" fecha_publicacion="19781229"><p class="titulo_num">TÍTULO II</p><p class="titulo_tit">De la Corona</p></version></bloque>
<bloque id="a62" tipo="precepto" titulo="Artículo 62"><version id_norma="X" fecha_publicacion="19781229"><p class="articulo">Artículo 62.</p><p class="parrafo">Corresponde al Rey:</p><p class="parrafo_2">a) Sancionar y promulgar las leyes.</p></version></bloque>
<bloque id="a21" tipo="precepto" titulo="Artículo 21"><version id_norma="X" fecha_publicacion="20151002"><p class="articulo">Artículo 21. Obligación de resolver.</p><p class="parrafo">1. Texto antiguo.</p></version><version id_norma="Y" fecha_publicacion="20200101"><p class="articulo">Artículo 21. Obligación de resolver.</p><p class="parrafo">1. Texto <em>vigente</em>.</p><blockquote><p class="nota_pie">Se modifica por…</p></blockquote></version></bloque>
<bloque id="a4bis" tipo="precepto" titulo="Artículo 4 bis"><version id_norma="X" fecha_publicacion="20151002"><p class="articulo">Artículo 4 bis. Prueba.</p><table><tr><td>Col 1</td><td>Col 2</td></tr></table></version></bloque>
</texto></data></response>`;

const EURLEX_OLD = `<html><body><div id="document1">
<p class="doc-ti">REGLAMENTO (UE) 2016/679 DEL PARLAMENTO EUROPEO</p>
<p class="normal">(1) La protección de las personas físicas…</p>
<p class="ti-section-1">CAPÍTULO IV</p><p class="ti-section-2"><span class="bold">Responsable del tratamiento</span></p>
<p class="ti-art" id="d1e3550-1-1">Artículo 33</p><p class="sti-art">Notificación de una violación</p>
<p class="normal">1. En caso de violación… a más tardar 72 horas…</p>
<table><tr><td><p class="normal">a)</p></td><td><p class="normal">describir la naturaleza…</p></td></tr></table>
</div></body></html>`;

const EURLEX_NEW = `<div id="docHtml"><p class="oj-doc-ti">REGLAMENTO</p><div class="eli-subdivision" id="art_25"><p class="oj-ti-art title-article-norm">Artículo 25</p><div class="eli-title"><p class="oj-sti-art stitle-article-norm">Efectos jurídicos de las firmas electrónicas</p></div><div><p class="oj-normal norm">2. Una firma electrónica cualificada tendrá un efecto jurídico equivalente al de una firma manuscrita.</p></div></div></div>`;

describe("normativa: lectura de fonts oficials", () => {
  it("BOE: articles, encapçalaments, darrera versió i sense notes", () => {
    const blocks = parseBoeConsolidated(BOE);
    expect(blocks.map((block: { id: string }) => block.id)).toEqual(["pr", "ti", "a62", "a21", "a4bis"]);
    expect(blocks[1]).toMatchObject({ kind: "heading", title: "TÍTULO II · De la Corona" });
    expect(blocks[2]).toMatchObject({ kind: "article", num: "62", title: "Artículo 62." });
    expect(blocks[2].paras.map((p: { t: string }) => p.t)).toEqual(["Corresponde al Rey:", "a) Sancionar y promulgar las leyes."]);
    expect(blocks[3].paras).toEqual([{ c: "parrafo", t: "1. Texto vigente." }]);
    expect(blocks[4]).toMatchObject({ num: "4 bis", paras: [{ c: "fila", t: "Col 1 Col 2" }] });
    expect(blocks[0].paras[0].t).toContain("justicia & la libertad");
  });

  it("EUR-Lex antic i nou", () => {
    const old = parseEurLex(EURLEX_OLD);
    const art = old.find((block: { num?: string }) => block.num === "33");
    expect(art.title).toBe("Artículo 33. Notificación de una violación");
    expect(art.paras.map((p: { t: string }) => p.t)).toEqual(["1. En caso de violación… a más tardar 72 horas…", "a) describir la naturaleza…"]);
    expect(old.some((block: { kind: string; title: string }) => block.kind === "heading" && block.title === "CAPÍTULO IV · Responsable del tratamiento")).toBe(true);
    const fresh = parseEurLex(EURLEX_NEW);
    expect(fresh.find((block: { num?: string }) => block.num === "25").paras[0].t).toContain("firma manuscrita");
  });

  it("números d'article", () => {
    expect(articleNumber("Artículo 155")).toBe("155");
    expect(articleNumber("Artículo 4 bis. Prueba")).toBe("4 bis");
    expect(articleNumber("Disposición adicional primera")).toBeUndefined();
  });
});
