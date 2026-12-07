// Converteix els textos oficials (XML de l'API de legislació consolidada del BOE i HTML d'EUR-Lex)
// en blocs senzills que la web pot mostrar i cercar: encapçalaments, articles i altres parts.
// Sense dependències: el format d'origen és prou regular per tractar-lo amb expressions regulars.

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", laquo: "«", raquo: "»", ordm: "º", ordf: "ª", iexcl: "¡", iquest: "¿", euro: "€", middot: "·", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

export function decode(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match);
}

export function plain(html) {
  return decode(html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
}

function attrs(source) {
  const out = {};
  for (const [, key, value] of source.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) out[key] = decode(value);
  return out;
}

// Taules: cada fila es converteix en un paràgraf amb les cel·les separades.
function flattenTables(html) {
  return html.replace(/<table[\s\S]*?<\/table>/gi, (table) => table
    .replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_, row) => {
      const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => plain(cell[1])).filter(Boolean);
      return cells.length ? `<p class="fila">${cells.join(" ").replace(/</g, "&lt;")}</p>` : "";
    })
    .replace(/<\/?(table|tbody|thead|tfoot|colgroup|col|caption)[^>]*>/gi, ""));
}

function paragraphs(html) {
  const out = [];
  for (const match of flattenTables(html).matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)) {
    const text = plain(match[2]);
    if (text) out.push({ c: attrs(match[1]).class || "", t: text });
  }
  return out;
}

export function articleNumber(title) {
  const match = /^art[íi]culo\s+(\d+[\w]*(?:\s+(?:bis|ter|quater|quinquies|sexies|septies))?)/i.exec(title.trim());
  return match ? match[1].replace(/\.$/, "").toLowerCase() : undefined;
}

const HEADING_CLASSES = /^(titulo|capitulo|seccion|subseccion|libro|parte|anexo)/;

/** XML de https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/{id}/texto */
export function parseBoeConsolidated(xml) {
  const blocks = [];
  for (const match of xml.matchAll(/<bloque\b([^>]*)>([\s\S]*?)<\/bloque>/gi)) {
    const meta = attrs(match[1]);
    const versions = [...match[2].matchAll(/<version\b[^>]*>([\s\S]*?)<\/version>/gi)];
    const body = (versions.at(-1)?.[1] ?? match[2]).replace(/<blockquote[\s\S]*?<\/blockquote>/gi, "");
    const paras = paragraphs(body);
    if (!paras.length) continue;
    const tipo = meta.tipo || "";
    if (tipo === "nota_inicial") continue;
    if (tipo === "encabezado" || paras.every((p) => HEADING_CLASSES.test(p.c))) {
      blocks.push({ id: meta.id, kind: "heading", title: paras.map((p) => p.t).join(" · "), level: /capitulo|seccion/.test(paras[0].c) ? 3 : 2 });
      continue;
    }
    const first = paras[0];
    const titled = first.c === "articulo" || /^art[íi]culo\s/i.test(first.t);
    const title = titled ? first.t : meta.titulo || "";
    const num = tipo === "precepto" ? articleNumber(meta.titulo || title) : undefined;
    blocks.push({ id: meta.id, kind: num ? "article" : "section", num, title: title.replace(/^\[|\]$/g, "") || "Text", paras: titled ? paras.slice(1) : paras });
  }
  return blocks;
}

/** HTML d'EUR-Lex (legal-content/ES/TXT/HTML/?uri=CELEX:...), format antic (ti-art) i nou (title-article-norm). */
export function parseEurLex(html) {
  const start = html.search(/<div[^>]+id="(?:document1|docHtml|TexteOnly)"/i);
  const paras = paragraphs(start >= 0 ? html.slice(start) : html);
  const blocks = [];
  let current = { id: "preambul", kind: "section", title: "Preámbulo y considerandos", paras: [] };
  let heading = [];
  const flushHeading = () => {
    if (!heading.length) return;
    blocks.push({ id: `h${blocks.length}`, kind: "heading", title: heading.join(" · "), level: /^(secci|subsecci)/i.test(heading[0]) ? 3 : 2 });
    heading = [];
  };
  const push = () => { if (current.paras.length || current.kind === "article") blocks.push(current); };
  for (const p of paras) {
    const cls = p.c;
    if (/(^|\s)(ti-art|title-article-norm)(\s|$)/.test(cls)) {
      push();
      flushHeading();
      const num = articleNumber(p.t);
      current = { id: `a${num ?? blocks.length}`, kind: num ? "article" : "section", num, title: p.t, paras: [] };
    } else if (/(^|\s)(sti-art|stitle-article-norm)(\s|$)/.test(cls) && current.kind === "article" && !current.paras.length) {
      current.title = `${current.title}. ${p.t}`;
    } else if (/(^|\s)(ti-section-\d|title-division-\d|title-annex-\d|ti-annex|doc-ti)(\s|$)/.test(cls)) {
      if (/doc-ti/.test(cls) && !blocks.length && !current.paras.length) continue;
      push();
      heading.push(p.t);
      current = { id: `s${blocks.length}`, kind: "section", title: p.t, paras: [] };
    } else {
      if (heading.length && current.kind === "section" && !current.paras.length) {
        flushHeading();
        current = { id: `s${blocks.length}`, kind: "section", title: "", paras: [] };
      }
      current.paras.push(p);
    }
  }
  push();
  flushHeading();
  return blocks.filter((block) => block.kind === "heading" || block.kind === "article" || block.paras.length).map((block) => block.kind === "section" && !block.title ? { ...block, title: "Text" } : block);
}
