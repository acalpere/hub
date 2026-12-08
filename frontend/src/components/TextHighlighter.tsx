import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { GciHighlight } from "../api";

/**
 * Subratllador que funciona sobre qualsevol text d'una pàgina (també el que arriba del servidor): pinta els trossos
 * desats amb l'API de ressaltats del navegador (CSS Custom Highlight), sense tocar l'HTML.
 * La barra «Subratlla» surt a dalt de la pantalla perquè el menú de selecció del mòbil (a baix) no la tapi.
 */

const HL_NAME = "study-hl";
const supported = typeof CSS !== "undefined" && "highlights" in CSS && typeof (window as any).Highlight === "function";

interface Flat { text: string; map: { node: Text; offset: number }[] }

// Tot el text de la zona sense espais, amb la posició de cada lletra: així una frase es troba encara que travessi
// negretes, enllaços o salts de línia.
function flatten(root: HTMLElement): Flat {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest("button, script, style, [data-no-hl]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let text = "";
  const map: Flat["map"] = [];
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const value = node.data;
    for (let i = 0; i < value.length; i++) {
      if (/\s/.test(value[i]!)) continue;
      text += value[i];
      map.push({ node, offset: i });
    }
  }
  return { text, map };
}

function rangesFor(root: HTMLElement, items: GciHighlight[]): { range: Range; id: number }[] {
  const flat = flatten(root);
  const out: { range: Range; id: number }[] = [];
  for (const item of items) {
    const needle = item.text.replace(/\s+/g, "");
    if (!needle) continue;
    let from = 0;
    while ((from = flat.text.indexOf(needle, from)) >= 0) {
      const start = flat.map[from];
      const end = flat.map[from + needle.length - 1];
      if (start && end) {
        const range = document.createRange();
        range.setStart(start.node, start.offset);
        range.setEnd(end.node, Math.min(end.offset + 1, end.node.data.length));
        out.push({ range, id: item.id });
      }
      from += needle.length;
    }
  }
  return out;
}

export function HighlightZone({ items, onAdd, onRemove, children }: {
  items: GciHighlight[];
  onAdd: (texts: string[]) => Promise<void>;
  onRemove: (id: number) => void;
  children: ReactNode;
}) {
  const zone = useRef<HTMLDivElement>(null);
  const painted = useRef<{ range: Range; id: number }[]>([]);
  const [selection, setSelection] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const last = useRef("");
  const hide = useRef<number>(undefined);

  const paint = useCallback(() => {
    const root = zone.current;
    if (!root || !supported) return;
    painted.current = rangesFor(root, items);
    (CSS as any).highlights.set(HL_NAME, new (window as any).Highlight(...painted.current.map((p) => p.range)));
  }, [items]);

  useLayoutEffect(() => { paint(); }, [paint]);
  useEffect(() => {
    const root = zone.current;
    if (!root || !supported) return;
    // El contingut pot arribar més tard (resums del servidor, «Més detalls»): es torna a pintar quan canvia.
    let timer = 0;
    const obs = new MutationObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(paint, 120); });
    obs.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { obs.disconnect(); window.clearTimeout(timer); (CSS as any).highlights.delete(HL_NAME); };
  }, [paint]);

  useEffect(() => {
    function onChange() {
      const sel = window.getSelection();
      const node = sel?.anchorNode;
      const el = node && (node.nodeType === 1 ? (node as Element) : node.parentElement);
      const editable = el?.closest("input, textarea, [contenteditable=''], [contenteditable='true'], [data-no-hl]");
      const inside = node && !editable && zone.current?.contains(node);
      const text = sel && !sel.isCollapsed && inside ? sel.toString() : "";
      window.clearTimeout(hide.current);
      if (text.trim().length >= 2) { last.current = text; setSelection(text); setPicked(null); }
      else hide.current = window.setTimeout(() => setSelection(""), 400);
    }
    document.addEventListener("selectionchange", onChange);
    return () => { document.removeEventListener("selectionchange", onChange); window.clearTimeout(hide.current); };
  }, []);

  // Tocar un subratllat permet treure'l.
  function onClick(event: React.MouseEvent) {
    if (!window.getSelection()?.isCollapsed) return;
    const doc = document as any;
    const pos = doc.caretPositionFromPoint?.(event.clientX, event.clientY);
    const range: Range | null = pos ? (() => { const r = document.createRange(); r.setStart(pos.offsetNode, pos.offset); return r; })() : doc.caretRangeFromPoint?.(event.clientX, event.clientY) ?? null;
    if (!range) return;
    const hit = painted.current.find((p) => p.range.isPointInRange(range.startContainer, range.startOffset));
    if (hit) setPicked(hit.id);
  }

  async function add() {
    const texts = (last.current || selection).split(/\n+/).map((t) => t.replace(/\s+/g, " ").trim()).filter((t) => t.length >= 2).map((t) => t.slice(0, 600));
    if (!texts.length) return;
    setBusy(true);
    try { await onAdd(texts); } finally { setBusy(false); }
    window.getSelection()?.removeAllRanges();
    last.current = "";
    setSelection("");
  }

  return <div ref={zone} className="hl-zone" onClick={onClick}>
    {children}
    {picked !== null ? <div className="gci-hl-bar" role="toolbar" aria-label="Subratllat">
      <button type="button" onClick={() => { onRemove(picked); setPicked(null); }}>Treu el subratllat</button>
      <button type="button" className="ghost" onClick={() => setPicked(null)}>Deixa'l</button>
    </div> : selection && <div className="gci-hl-bar" role="toolbar" aria-label="Subratllador">
      <button type="button" disabled={busy} onPointerDown={(event) => event.preventDefault()} onClick={() => void add()}><span className="gci-hl-swatch" aria-hidden="true" /> Subratlla</button>
    </div>}
  </div>;
}
