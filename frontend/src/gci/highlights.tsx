import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api, type GciHighlight } from "../api";
import { blockForTopic, topicBySlug } from "./content";
import { summaryFor } from "./summaries";

/** Subratllats del temari, desats al servidor perquè es vegin igual al mòbil i a l'ordinador. */
export function useHighlights() {
  const [items, setItems] = useState<GciHighlight[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    api.gciHighlights().then(setItems).catch(() => undefined).finally(() => setLoaded(true));
  }, []);
  const add = useCallback(async (topic: string, part: number, text: string) => {
    const created = await api.addGciHighlight(topic, part, text);
    setItems((current) => [...current, created]);
  }, []);
  const remove = useCallback(async (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
    await api.deleteGciHighlight(id).catch(() => undefined);
  }, []);
  return { items, loaded, add, remove };
}

const clean = (text: string) => text.replace(/\s+/g, " ").trim();

/** Divideix una selecció en fragments d'un sol paràgraf i troba a quin punt del tema pertany cadascun. */
export function fragmentsFor(topic: string, selected: string): { part: number; text: string }[] {
  const summary = summaryFor(topic);
  if (!summary) return [];
  return selected.split(/\n+/).map(clean).filter((line) => line.length >= 2).flatMap((text) => {
    const part = summary.parts.findIndex((item) => item.points.some((point) => point.includes(text)));
    return part >= 0 ? [{ part, text: text.slice(0, 600) }] : [];
  });
}

/** Text d'un punt amb els trossos subratllats embolcallats en <mark>. */
export function marked(text: string, highlights: GciHighlight[], onPick: (id: number) => void): ReactNode {
  const ranges: { start: number; end: number; id: number }[] = [];
  for (const item of highlights) {
    let from = 0;
    while (item.text && (from = text.indexOf(item.text, from)) >= 0) {
      ranges.push({ start: from, end: from + item.text.length, id: item.id });
      from += item.text.length;
    }
  }
  if (!ranges.length) return text;
  ranges.sort((a, b) => a.start - b.start);
  const merged: typeof ranges = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }
  const out: ReactNode[] = [];
  let cursor = 0;
  merged.forEach((range, i) => {
    if (range.start > cursor) out.push(text.slice(cursor, range.start));
    out.push(<mark key={i} className="gci-hl" onClick={(event) => { event.stopPropagation(); onPick(range.id); }}>{text.slice(range.start, range.end)}</mark>);
    cursor = range.end;
  });
  if (cursor < text.length) out.push(text.slice(cursor));
  return out;
}

/** Barra fixa a baix: apareix quan selecciones text d'un resum, o quan toques un subratllat. */
export function HighlightBar({ topic, picked, onAdd, onRemove, onClearPick }: {
  topic: string;
  picked: number | null;
  onAdd: (fragments: { part: number; text: string }[]) => Promise<void>;
  onRemove: (id: number) => void;
  onClearPick: () => void;
}) {
  const [selection, setSelection] = useState("");
  const [busy, setBusy] = useState(false);
  const last = useRef("");
  const hide = useRef<number>(undefined);

  useEffect(() => {
    function onChange() {
      const sel = window.getSelection();
      const node = sel?.anchorNode;
      const inside = node && (node.nodeType === 1 ? (node as Element) : node.parentElement)?.closest("[data-hl-zone]");
      const text = sel && !sel.isCollapsed && inside ? sel.toString() : "";
      window.clearTimeout(hide.current);
      if (text.trim().length >= 2) {
        last.current = text;
        setSelection(text);
      } else {
        hide.current = window.setTimeout(() => setSelection(""), 400);
      }
    }
    document.addEventListener("selectionchange", onChange);
    return () => { document.removeEventListener("selectionchange", onChange); window.clearTimeout(hide.current); };
  }, []);

  async function add() {
    const fragments = fragmentsFor(topic, last.current || selection);
    if (!fragments.length) return;
    setBusy(true);
    try { await onAdd(fragments); } finally { setBusy(false); }
    window.getSelection()?.removeAllRanges();
    last.current = "";
    setSelection("");
  }

  if (picked !== null) return <div className="gci-hl-bar" role="toolbar" aria-label="Subratllat">
    <button type="button" onClick={() => { onRemove(picked); onClearPick(); }}>Treu el subratllat</button>
    <button type="button" className="ghost" onClick={onClearPick}>Deixa'l</button>
  </div>;
  if (!selection) return null;
  return <div className="gci-hl-bar" role="toolbar" aria-label="Subratllador">
    <button type="button" disabled={busy} onPointerDown={(event) => event.preventDefault()} onClick={() => void add()}><span className="gci-hl-swatch" aria-hidden="true" /> Subratlla</button>
  </div>;
}

/** Text que rep el generador de preguntes: cada subratllat amb el seu tema i el resum del punt. */
export function materialFor(items: GciHighlight[], limit = 11500): string {
  const groups = new Map<string, GciHighlight[]>();
  for (const item of items) {
    const key = `${item.topic}|${item.part}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const keys = [...groups.keys()].sort(() => Math.random() - 0.5);
  let out = "";
  for (const key of keys) {
    const list = groups.get(key)!;
    const [slug = "", partText = "0"] = key.split("|");
    const topic = topicBySlug(slug);
    const block = blockForTopic(slug);
    const part = Number(partText);
    const summary = summaryFor(slug)?.parts[part];
    const chunk = `[Bloc ${block?.number} · Tema ${topic?.number} · ${topic?.title}] Punt: ${topic?.subtopics[part] ?? ""}\n`
      + list.map((item) => `SUBRATLLAT: «${item.text}»`).join("\n")
      + (summary ? `\nResum del punt: ${summary.points.join(" ")}` : "") + "\n\n";
    if (out.length + chunk.length > limit) {
      const short = chunk.split("\nResum del punt:")[0] + "\n\n";
      if (out.length + short.length <= limit) out += short;
      continue;
    }
    out += chunk;
  }
  return out.trim();
}
