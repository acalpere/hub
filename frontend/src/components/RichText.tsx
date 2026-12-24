import { Fragment, type ReactNode } from "react";

type Block = { kind: "title" | "p" | "li" | "code"; text: string } | { kind: "note"; tone: "extern" | "revise" | "quote"; label: string; blocks: Block[] };

// Requadres del tutor del TFM: el que no surt de la memòria i el que s'hi hauria de revisar.
const NOTE = /^(\*{0,2})\s*(De fora|Revisa-ho al TFM)\s*:?\s*\1\s*:?\s*/i;

// El text del tutor porta els títols entre dos asteriscs, els punts amb guionet i els requadres amb «> »: es converteix en blocs.
export function parse(raw: string): Block[] {
  const out: Block[] = [];
  const lines = raw.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!.trim();
    if (!l || /^([-*_])\1{2,}$/.test(l)) continue; // les ratlles «---» no es pinten
    if (l.startsWith("```")) {
      const code: string[] = [];
      while (++i < lines.length && !lines[i]!.trim().startsWith("```")) code.push(lines[i]!);
      if (code.length) out.push({ kind: "code", text: code.join("\n") });
      continue;
    }
    if (l.startsWith(">")) {
      const inside: string[] = [];
      for (; i < lines.length && lines[i]!.trim().startsWith(">"); i++) {
        const text = lines[i]!.trim().replace(/^>\s?/, "");
        if (inside.length && NOTE.test(text)) break; // dos requadres seguits
        inside.push(text);
      }
      i--;
      const label = NOTE.exec(inside[0]!)?.[2] ?? "";
      if (label) inside[0] = inside[0]!.replace(NOTE, "");
      const tone = !label ? "quote" : /^de fora/i.test(label) ? "extern" : "revise";
      out.push({ kind: "note", tone, label: tone === "extern" ? "De fora" : tone === "revise" ? "Revisa-ho al TFM" : "", blocks: parse(inside.join("\n")) });
      continue;
    }
    const title = /^(?:#+\s*)?\*\*([^*]+)\*\*:?$/.exec(l) ?? /^#+\s*(.+?)\*{0,2}$/.exec(l);
    if (title) out.push({ kind: "title", text: title[1]!.replace(/\*+/g, "").trim() });
    else if (/^[-•*]\s+/.test(l)) out.push({ kind: "li", text: l.replace(/^[-•*]\s+/, "") });
    else out.push({ kind: "p", text: l });
  }
  return out;
}

// Negreta (**text**), cursiva (*text*) i codi (`text`) en línia, sense deixar els signes a la vista.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*(?:[^*]|\*[^*]+\*)+\*\*|\*[^*\s](?:[^*]*[^*\s])?\*|`[^`]+`)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{inline(part.slice(2, -2))}</strong>
      : part.startsWith("`") && part.endsWith("`") && part.length > 2 ? <code key={i}>{part.slice(1, -1)}</code>
        : part.length > 2 && part.startsWith("*") && part.endsWith("*") ? <em key={i}>{part.slice(1, -1)}</em>
          : part,
  );
}

function Blocks({ blocks, lead }: { blocks: Block[]; lead: boolean }) {
  return blocks.map((b, i) => (
    <Fragment key={i}>
      {b.kind === "note" ? (
        <aside className={`note-box ${b.tone}`}>
          {b.label && <p className="note-label">{b.label}</p>}
          <Blocks blocks={b.blocks} lead={false} />
        </aside>
      ) : b.kind === "title" ? (
        <h3 className="brief-title">{b.text}</h3>
      ) : b.kind === "code" ? (
        <pre className="brief-code"><code>{b.text}</code></pre>
      ) : b.kind === "li" ? (
        <p className="brief-li">{inline(b.text)}</p>
      ) : (
        <p className={lead && i === 0 ? "brief-def" : undefined}>{inline(b.text)}</p>
      )}
    </Fragment>
  ));
}

// Text del tutor amb format: títols (en vi), punts, negretes i requadres. Amb `lead`, el primer paràgraf és la definició destacada.
export function RichText({ text, lead = false }: { text: string; lead?: boolean }) {
  return <Blocks blocks={parse(text)} lead={lead} />;
}
