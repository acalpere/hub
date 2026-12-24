/** Llegeix al navegador un document per a l'assistent (PDF, Word, LibreOffice o text) i el talla en apartats. */
import { openZip, readMemory } from "../tfm/odt";

export interface Section { title: string; text: string }
export const ACCEPT = ".pdf,.odt,.docx,.txt,.md";

const tidy = (text: string) => text.replace(/[\s\u00a0]+/g, " ").trim();
const filled = (sections: Section[]) => sections.map(({ title, text }) => ({ title: title.slice(0, 400), text: text.trim() })).filter((s) => s.text);

export async function readDocument(file: File): Promise<Section[]> {
  const type = file.name.split(".").pop()!.toLowerCase();
  const title = file.name.replace(/\.[^.]+$/, "");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let sections: Section[];
  if (type === "odt") sections = (await readMemory(bytes, title)).sections;
  else if (type === "docx") sections = await readDocx(bytes, title);
  else if (type === "pdf") sections = await readPdf(bytes, file.name);
  else if (type === "txt" || type === "md") sections = readText(new TextDecoder().decode(bytes), title);
  else throw new Error(`No puc llegir «${file.name}»: ha de ser PDF, .odt, .docx, .txt o .md.`);
  sections = filled(sections);
  if (!sections.length) throw new Error(`«${file.name}» no té text. Si és un PDF escanejat, no el puc llegir.`);
  return sections;
}

/** Text pla o Markdown: els títols són les línies amb #. */
export function readText(text: string, title: string): Section[] {
  const sections: Section[] = [{ title, text: "" }];
  for (const line of text.split(/\r?\n/)) {
    const heading = /^#{1,4}\s+(.+?)\s*#*$/.exec(line);
    if (heading) sections.push({ title: heading[1]!, text: "" });
    else sections[sections.length - 1]!.text += `${line}\n`;
  }
  return sections;
}

export async function readDocx(bytes: Uint8Array, title: string): Promise<Section[]> {
  const files = openZip(bytes);
  const xml = async (name: string) => {
    const file = files.get(name);
    return file ? new DOMParser().parseFromString(new TextDecoder().decode(await file()), "application/xml") : null;
  };
  const [main, styles] = await Promise.all([xml("word/document.xml"), xml("word/styles.xml")]);
  const body = main?.getElementsByTagName("w:body")[0];
  if (!body) throw new Error("Aquest fitxer no és un document de Word.");
  // Estils de títol: es diuen «heading 1» en qualsevol idioma de Word.
  const headings = new Set(Array.from(styles?.getElementsByTagName("w:style") ?? [])
    .filter((style) => /^(heading \d|title)$/i.test(style.getElementsByTagName("w:name")[0]?.getAttribute("w:val") ?? ""))
    .map((style) => style.getAttribute("w:styleId")));
  const textOf = (el: Element) => tidy(Array.from(el.getElementsByTagName("*")).map((node) =>
    node.nodeName === "w:t" ? node.textContent : node.nodeName === "w:tab" || node.nodeName === "w:br" ? " " : "").join(""));
  const sections: Section[] = [{ title, text: "" }];
  const add = (line: string) => { if (line) sections[sections.length - 1]!.text += `${line}\n\n`; };
  const walk = (parent: Element) => {
    for (const el of Array.from(parent.children)) {
      if (el.nodeName === "w:p") {
        const text = textOf(el);
        if (text && headings.has(el.getElementsByTagName("w:pStyle")[0]?.getAttribute("w:val") ?? "")) sections.push({ title: text, text: "" });
        else add(el.getElementsByTagName("w:numPr").length && text ? `- ${text}` : text);
      } else if (el.nodeName === "w:tbl") {
        for (const row of Array.from(el.getElementsByTagName("w:tr"))) {
          add(`- ${Array.from(row.getElementsByTagName("w:tc")).map(textOf).filter(Boolean).join(" · ")}`.replace(/^- $/, ""));
        }
      } else if (el.nodeName === "w:sdt" || el.nodeName === "w:sdtContent") walk(el);
    }
  };
  walk(body);
  return sections;
}

const PAGES = 4; // un PDF sense títols clars es talla de quatre en quatre pàgines

export interface Line { text: string; size: number; page: number }

async function readPdf(bytes: Uint8Array, name: string): Promise<Section[]> {
  // El lector de PDF pesa: només es baixa quan cal.
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: bytes });
  const pdf = await task.promise.catch((reason: Error) => {
    throw new Error(reason.name === "PasswordException" ? `«${name}» té contrasenya: treu-l'hi i torna'l a afegir.` : `No puc obrir «${name}».`);
  });
  const lines: Line[] = [];
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const { items } = await page.getTextContent();
      let text = "", size = 0;
      const push = () => { if (tidy(text)) lines.push({ text: tidy(text), size, page: n }); text = ""; size = 0; };
      let y: number | null = null;
      for (const item of items) {
        if (!("str" in item)) continue;
        const at = item.transform[5] as number;
        if (y !== null && Math.abs(at - y) > 2 && item.str.trim()) push();
        if (item.str.trim()) { y = at; size = Math.max(size, Math.round(item.height * 2) / 2); }
        text += item.str;
        if (item.hasEOL) push();
      }
      push();
      page.cleanup();
    }
  } finally {
    await task.destroy();
  }
  return pdfSections(lines);
}

/** Els títols d'un PDF són les línies curtes amb lletra més grossa que la del text. */
export function pdfSections(all: Line[]): Section[] {
  // Capçaleres i peus: la primera o l'última línia de la pàgina, si es repeteix (tret del número) a moltes pàgines.
  const pages = new Set(all.map((line) => line.page)).size;
  const edge = (n: number) => all[n - 1]?.page !== all[n]!.page || all[n + 1]?.page !== all[n]!.page;
  const same = (text: string) => text.replace(/\d+/g, "#");
  const seen = new Map<string, number>();
  all.forEach((line, n) => { if (edge(n)) seen.set(same(line.text), (seen.get(same(line.text)) ?? 0) + 1); });
  const lines = all.filter((line, n) => !(pages > 5 && edge(n) && seen.get(same(line.text))! > pages * 0.4));

  const weight = new Map<number, number>();
  for (const line of lines) weight.set(line.size, (weight.get(line.size) ?? 0) + line.text.length);
  const body = [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  const isTitle = (line: Line) => line.size >= body * 1.15 && line.text.length < 160 && /\p{L}{2}/u.test(line.text);

  const sections: (Section & { page: number })[] = [];
  let title: Line | null = null; // un títol de dues línies és un de sol
  for (const line of lines) {
    const last = sections[sections.length - 1];
    if (isTitle(line)) {
      if (title && last && !last.text && title.size === line.size && title.page === line.page) last.title += ` ${line.text}`;
      else sections.push({ title: line.text, text: "", page: line.page });
      title = line;
      continue;
    }
    title = null;
    if (!last || line.page >= last.page + PAGES) {
      const name = last ? last.title.replace(/ \(pàg\. \d+\)$/, "") : "Inici";
      sections.push({ title: `${name} (pàg. ${line.page})`, text: "", page: line.page });
    }
    const open = sections[sections.length - 1]!;
    // Les línies d'un paràgraf s'ajunten; un punt al final de línia el tanca.
    open.text = /\p{L}-$/u.test(open.text) ? open.text.slice(0, -1) + line.text
      : open.text + (!open.text ? "" : /[.:;!?]$/.test(open.text) ? "\n" : " ") + line.text;
  }
  return sections.map(({ title: name, text }) => ({ title: name, text }));
}
