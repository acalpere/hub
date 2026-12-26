/**
 * Llegeix la memòria (.odt) al navegador: apartats, taules, llistes i figures amb peu «Figura N.M: …».
 * Fa el mateix que scripts/import_tfm_memory.py, però sense pandoc ni passar el fitxer sencer pel servidor.
 */
import type { TfmFigure } from "./Figures";
import type { TfmSection } from "./content";

export interface ParsedFigure extends TfmFigure { image: Uint8Array; type: string }
export interface ParsedMemory { sections: TfmSection[]; figures: ParsedFigure[]; saved: string | null }

const CAPTION = /^Figura\s+(\d+\.\d+)\s*[:.]\s*(.*)$/s;
const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml", bmp: "image/bmp" };
// Índex, comentaris, canvis esborrats i notes: no són text de la memòria.
const SKIP = new Set(["text:table-of-content", "text:illustration-index", "text:table-index", "text:alphabetical-index", "text:tracked-changes", "text:sequence-decls", "office:annotation", "office:forms", "text:note", "svg:title", "svg:desc"]);

// --- zip -----------------------------------------------------------------------------------

/** Els fitxers d'un .zip (un .odt ho és), descomprimits quan es demanen. */
export function openZip(bytes: Uint8Array): Map<string, () => Promise<Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("Aquest fitxer està malmès o no és el que diu el nom.");
  const files = new Map<string, () => Promise<Uint8Array>>();
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const [name, extra, comment] = [28, 30, 32].map((o) => view.getUint16(at + o, true)) as [number, number, number];
    const local = view.getUint32(at + 42, true);
    const path = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + name));
    files.set(path, async () => {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.slice(start, start + size);
      if (method === 0) return data;
      if (method !== 8) throw new Error("No puc obrir aquest document: torna'l a desar com a .odt amb LibreOffice.");
      const inflated = new Response(data).body!.pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(inflated).arrayBuffer());
    });
    at += 46 + name + extra + comment;
  }
  return files;
}

// --- estils (negreta i cursiva) ----------------------------------------------------------------

interface Style { parent: string; bold?: boolean; italic?: boolean }

function readStyles(docs: Document[]): Map<string, Style> {
  const styles = new Map<string, Style>();
  for (const doc of docs) {
    for (const el of Array.from(doc.getElementsByTagName("style:style"))) {
      if (el.getAttribute("style:family") !== "text") continue;
      const props = el.getElementsByTagName("style:text-properties")[0];
      const weight = props?.getAttribute("fo:font-weight");
      const slant = props?.getAttribute("fo:font-style");
      styles.set(el.getAttribute("style:name") ?? "", {
        parent: el.getAttribute("style:parent-style-name") ?? "",
        bold: weight ? weight === "bold" || Number(weight) >= 600 : undefined,
        italic: slant ? slant !== "normal" : undefined,
      });
    }
  }
  return styles;
}

// --- text ----------------------------------------------------------------------------------

const slugOf = (text: string) =>
  text.normalize("NFKD").replace(/[^\x00-\x7f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90) || "apartat";
const tidy = (text: string) => text.replace(/[\s\u00a0]+/g, " ").trim();

interface Run { text: string; mark: "" | "*" | "**" }

/** El text d'un paràgraf, amb **negreta** i *cursiva*, i les imatges que hi ha pel mig. */
function inline(el: Element, styles: Map<string, Style>, images: string[]): string {
  const runs: Run[] = [];
  const add = (text: string, mark: Run["mark"]) => {
    const last = runs[runs.length - 1];
    if (last && last.mark === mark) last.text += text;
    else if (text) runs.push({ text, mark });
  };
  const look = (name: string, key: "bold" | "italic"): boolean | undefined => {
    for (let style = styles.get(name), depth = 0; style && depth < 10; style = styles.get(style.parent), depth++) {
      if (style[key] !== undefined) return style[key];
    }
    return undefined;
  };
  const walk = (node: Element, bold: boolean, italic: boolean) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) { add((child.nodeValue ?? "").replace(/[\t\r\n ]+/g, " "), bold ? "**" : italic ? "*" : ""); continue; }
      if (child.nodeType !== 1) continue;
      const tag = child as Element;
      if (SKIP.has(tag.nodeName)) continue;
      if (tag.nodeName === "text:s" || tag.nodeName === "text:tab" || tag.nodeName === "text:line-break") { add(" ", bold ? "**" : italic ? "*" : ""); continue; }
      if (tag.nodeName === "draw:image") {
        const href = tag.getAttribute("xlink:href");
        if (href) images.push(href.replace(/^\.\//, ""));
        continue;
      }
      const name = tag.nodeName === "text:span" ? tag.getAttribute("text:style-name") ?? "" : "";
      walk(tag, look(name, "bold") ?? bold, look(name, "italic") ?? italic);
    }
  };
  walk(el, false, false);
  // Els asteriscs van arran de paraula: els espais de les vores queden a fora.
  const text = runs.map(({ text, mark }) => {
    const body = text.trim();
    if (!mark || !body) return text;
    return `${text.slice(0, text.length - text.trimStart().length)}${mark}${body}${mark}${text.slice(text.trimEnd().length)}`;
  }).join("");
  return tidy(text);
}

// --- document ------------------------------------------------------------------------------

/** `untitled`: nom de l'apartat que recull el text d'abans del primer títol; sense, aquell text no es llegeix. */
export async function readMemory(bytes: Uint8Array, untitled = ""): Promise<ParsedMemory> {
  const files = openZip(bytes);
  const xml = async (name: string) => {
    const file = files.get(name);
    if (!file) return null;
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(await file()), "application/xml");
    return doc.getElementsByTagName("parsererror").length ? null : doc;
  };
  const [content, common, meta] = await Promise.all([xml("content.xml"), xml("styles.xml"), xml("meta.xml")]);
  const body = content?.getElementsByTagName("office:text")[0];
  if (!content || !body) throw new Error("Aquest fitxer no és un document de text .odt de LibreOffice.");
  const styles = readStyles([common, content].filter((doc): doc is Document => doc !== null));

  type Open = TfmSection & { lines: string[] };
  const sections: Open[] = untitled ? [{ slug: "document", title: untitled, level: 1, parent: null, text: "", lines: [] }] : [];
  const parents: (string | undefined)[] = [];
  const used = new Set<string>();
  const found: { id: string; caption: string; section: string; path: string }[] = [];
  let pending: string | null = null; // imatge que espera el seu peu

  const current = () => sections[sections.length - 1];
  const block = (line: string) => {
    const open = current();
    if (!open || !line) return;
    if (open.lines.length) open.lines.push("");
    open.lines.push(line);
  };

  function paragraph(el: Element): string {
    const images: string[] = [];
    const text = inline(el, styles, images);
    if (images.length) pending = images[images.length - 1]!;
    if (text && pending) {
      const caption = text.replace(/\*+/g, "");
      const match = CAPTION.exec(caption);
      if (match && !found.some((figure) => figure.id === match[1])) {
        found.push({ id: match[1]!, caption, section: current()?.slug ?? "", path: pending });
      }
      pending = null;
    }
    return text;
  }

  function heading(el: Element) {
    const title = inline(el, styles, []).replace(/\*+/g, "");
    if (!title) return;
    const level = Math.max(1, Number(el.getAttribute("text:outline-level")) || 1);
    if (level > 4) { block(`**${title}**`); return; }
    const base = slugOf(title);
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    used.add(slug);
    const parent = parents.slice(1, level).reverse().find(Boolean) ?? null;
    parents.length = level;
    parents[level] = slug;
    pending = null;
    sections.push({ slug, title, level, parent, text: "", lines: [] });
  }

  function cells(row: Element): string {
    return Array.from(row.children)
      .filter((cell) => cell.nodeName === "table:table-cell")
      .map((cell) => tidy(Array.from(cell.getElementsByTagName("text:p")).map(paragraph).filter(Boolean).join(" ")))
      .filter(Boolean)
      .join(" · ");
  }

  function list(el: Element, ordered: boolean, depth = 0): string[] {
    const lines: string[] = [];
    let n = 0;
    for (const item of Array.from(el.children)) {
      if (item.nodeName !== "text:list-item" && item.nodeName !== "text:list-header") continue;
      const own: string[] = [];
      const nested: string[] = [];
      for (const child of Array.from(item.children)) {
        if (child.nodeName === "text:list") nested.push(...list(child, isOrdered(child, depth + 1) ?? ordered, depth + 1));
        else if (child.nodeName === "text:h") own.push(inline(child, styles, []));
        else if (child.nodeName === "text:p") own.push(paragraph(child));
      }
      const text = tidy(own.filter(Boolean).join(" "));
      if (text) lines.push(ordered ? `${++n}. ${text}` : `- ${text}`);
      lines.push(...nested);
    }
    return lines;
  }

  const listStyles = new Map<string, Element>();
  for (const doc of [common, content]) {
    for (const el of Array.from(doc?.getElementsByTagName("text:list-style") ?? [])) listStyles.set(el.getAttribute("style:name") ?? "", el);
  }
  function isOrdered(el: Element, depth: number): boolean | null {
    const style = listStyles.get(el.getAttribute("text:style-name") ?? "");
    const level = style && Array.from(style.children).find((child) => child.getAttribute("text:level") === String(depth + 1));
    return level ? level.nodeName === "text:list-level-style-number" && !!level.getAttribute("style:num-format") : null;
  }

  function walk(parent: Element) {
    for (const el of Array.from(parent.children)) {
      if (SKIP.has(el.nodeName)) continue;
      if (el.nodeName === "text:h") heading(el);
      else if (el.nodeName === "text:p") block(paragraph(el));
      else if (el.nodeName === "table:table") {
        const rows = Array.from(el.getElementsByTagName("table:table-row")).map(cells).filter(Boolean);
        block(rows.map((row) => `- ${row}`).join("\n"));
      } else if (el.nodeName === "text:list") {
        // LibreOffice de vegades posa els títols numerats dins d'una llista.
        const headings = Array.from(el.getElementsByTagName("text:h"));
        if (headings.length) headings.forEach(heading);
        else block(list(el, isOrdered(el, 0) ?? false).join("\n"));
      } else walk(el); // seccions, marcs…
    }
  }
  walk(body);
  if (!sections.length) throw new Error("No hi trobo cap títol: els apartats han de portar els estils «Encapçalament 1, 2…».");

  const figures: ParsedFigure[] = [];
  for (const { path, ...figure } of found) {
    const type = TYPES[path.split(".").pop()!.toLowerCase()];
    const image = files.get(path);
    if (image && type) figures.push({ ...figure, file: `figura-${figure.id.replace(".", "-")}.png`, image: await image(), type });
  }
  const date = meta?.getElementsByTagName("dc:date")[0]?.textContent ?? null;
  return { sections: sections.map(({ lines, ...section }) => ({ ...section, text: lines.join("\n") })), figures, saved: date };
}

const MAX_WIDTH = 1400;

/** La figura en PNG (com a molt 1400 px d'amplada), en base64, a punt per enviar. */
export async function figurePng(figure: ParsedFigure): Promise<string> {
  const url = URL.createObjectURL(new Blob([figure.image], { type: figure.type }));
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const scale = Math.min(1, MAX_WIDTH / picture.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(picture.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(picture.naturalHeight * scale));
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png").split(",")[1]!;
  } finally {
    URL.revokeObjectURL(url);
  }
}
