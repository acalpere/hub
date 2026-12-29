import { Fragment, type ReactNode } from "react";

// Markdown d'un document d'estudi: títols, paràgrafs, llistes, taules i negretes. Les paraules entre claudàtors
// (les preposicions) es pinten.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*.+?\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.length > 4 ? <strong key={i}>{marks(part.slice(2, -2))}</strong> : <Fragment key={i}>{marks(part)}</Fragment>);
}
export const marks = (text: string) => text.split(/(\[[^\]]+\])/g).map((part, i) =>
  part.startsWith("[") ? <mark key={i} className="pv-mark">{part.slice(1, -1)}</mark> : part);

const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

function Table({ lines }: { lines: string[] }) {
  const [head = [], , ...rows] = lines.map(cells);
  return <div className="guide-table"><table>
    <thead><tr>{head.map((cell, i) => <th key={i} scope="col">{inline(cell)}</th>)}</tr></thead>
    <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, k) => <td key={k} data-label={head[k]?.replace(/[*[\]]/g, "")}>{inline(cell)}</td>)}</tr>)}</tbody>
  </table></div>;
}

type Kind = "table" | "ul" | "ol" | "title" | "p";
const kindOf = (line: string): Kind => line.startsWith("|") ? "table" : line.startsWith("- ") ? "ul" : /^\d+\. /.test(line) ? "ol" : line.startsWith("### ") ? "title" : "p";

export function GuideText({ text }: { text: string }) {
  const blocks: { kind: Kind; lines: string[] }[] = [];
  let last: Kind | "" = "";
  for (const line of text.split("\n")) {
    if (!line.trim()) { last = ""; continue; }
    const kind = kindOf(line);
    if (kind === last && kind !== "title") blocks[blocks.length - 1]!.lines.push(line);
    else blocks.push({ kind, lines: [line] });
    last = kind;
  }
  return <div className="guide">{blocks.map(({ kind, lines }, i) => {
    if (kind === "table") return <Table key={i} lines={lines} />;
    if (kind === "title") return <h2 key={i}>{inline(lines[0]!.slice(4))}</h2>;
    if (kind === "p") return <p key={i}>{inline(lines.join(" "))}</p>;
    const items = lines.map((line, k) => <li key={k}>{inline(line.replace(/^(- |\d+\. )/, ""))}</li>);
    return kind === "ul" ? <ul key={i}>{items}</ul> : <ol key={i}>{items}</ol>;
  })}</div>;
}
