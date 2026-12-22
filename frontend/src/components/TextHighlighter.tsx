import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { GciHighlight } from "../api";

/**
 * Subratllador que funciona sobre qualsevol text d'una pàgina (també el que arriba del servidor): pinta els trossos
 * desats amb l'API de ressaltats del navegador (CSS Custom Highlight), sense tocar l'HTML.
 * Cada subratllat es queda només allà on s'ha fet: es desa el text i quina aparició és (`part`, comptant des d'1),
 * de manera que si la mateixa frase surt més avall no es pinta. Els antics (`part` 0) es pinten a la primera aparició.
 * La barra «Subratlla» surt a dalt de la pantalla perquè el menú de selecció del mòbil (a baix) no la tapi; a
 * l'ordinador, sota la línia de la capçalera, a la dreta.
 */

const HL_NAME = "study-hl";
const supported = typeof CSS !== "undefined" && "highlights" in CSS && typeof (window as any).Highlight === "function";
const MAX = 600;

interface Flat { text: string; map: { node: Text; offset: number }[]; gap: boolean[] }
interface Span { start: number; end: number } // posicions dins de Flat.text, `end` exclosa
interface Painted extends Span { id: number; range: Range }

// Tot el text de la zona sense espais, amb la posició de cada lletra: així una frase es troba encara que travessi
// negretes, enllaços o salts de línia. `gap` diu si abans de la lletra hi havia un espai (per refer el text llegible).
function flatten(root: HTMLElement): Flat {
  // El text d'una altra zona de subratllat que hi hagi a dins (l'assistent del Repàs general) és d'aquella zona.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest("button, script, style, [data-no-hl]") || n.parentElement?.closest(".hl-zone") !== root ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let text = "";
  const map: Flat["map"] = [];
  const gap: boolean[] = [];
  let space = false;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const value = node.data;
    for (let i = 0; i < value.length; i++) {
      if (/\s/.test(value[i]!)) { space = true; continue; }
      text += value[i];
      map.push({ node, offset: i });
      gap.push(space);
      space = false;
    }
  }
  return { text, map, gap };
}

function occurrences(flat: Flat, needle: string): number[] {
  const out: number[] = [];
  if (!needle) return out;
  for (let from = flat.text.indexOf(needle); from >= 0; from = flat.text.indexOf(needle, from + 1)) out.push(from);
  return out;
}

function rangeOf(flat: Flat, span: Span): Range | null {
  const start = flat.map[span.start];
  const end = flat.map[span.end - 1];
  if (!start || !end) return null;
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, Math.min(end.offset + 1, end.node.data.length));
  return range;
}

function paintedFor(flat: Flat, items: GciHighlight[]): Painted[] {
  const out: Painted[] = [];
  for (const item of items) {
    const needle = item.text.replace(/\s+/g, "");
    const found = occurrences(flat, needle);
    if (!found.length) continue;
    const start = found[Math.max(0, Math.min((item.part || 1) - 1, found.length - 1))]!;
    const span = { start, end: start + needle.length };
    const range = rangeOf(flat, span);
    if (range) out.push({ ...span, id: item.id, range });
  }
  return out;
}

// Quines lletres de la zona cobreix la selecció (cerca binària: les posicions van en ordre dins del document).
function spanOf(flat: Flat, sel: Range): Span | null {
  const n = flat.map.length;
  const cmp = (i: number, offset: number) => {
    const at = flat.map[i]!;
    try { return sel.comparePoint(at.node, at.offset + offset); } catch { return -1; }
  };
  let lo = 0, hi = n;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (cmp(mid, 0) >= 0) hi = mid; else lo = mid + 1; }
  const start = lo;
  lo = start; hi = n;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (cmp(mid, 1) <= 0) lo = mid + 1; else hi = mid; }
  const end = lo;
  return end - start >= 2 ? { start, end } : null;
}

function readable(flat: Flat, span: Span): string {
  let out = "";
  for (let i = span.start; i < span.end; i++) out += (i > span.start && flat.gap[i] ? " " : "") + flat.text[i];
  return out;
}

// Retalla el tros perquè el text desat, comptant-hi els espais, no passi del límit del servidor.
function capped(flat: Flat, span: Span): Span {
  let length = 0;
  for (let i = span.start; i < span.end; i++) {
    length += i > span.start && flat.gap[i] ? 2 : 1;
    if (length > MAX) return { start: span.start, end: i };
  }
  return span;
}

// Lloc de la barra a l'ordinador: sempre sota la línia de la capçalera, a la dreta, hi hagi o no l'assistent al costat.
// Si l'assistent és una finestra al mig, a sobre d'ella. Al mòbil (o si no hi cap), a dalt de tot, com diu el CSS.
const BAR_ROOM = 60;
function placeBar(root: HTMLElement | null): CSSProperties | undefined {
  if (!root || window.innerWidth < 900) return undefined;
  const dialog = root.closest(".aws-assist:not(.inline)")?.getBoundingClientRect();
  if (dialog) {
    if (dialog.top < BAR_ROOM) return undefined;
    return { top: "auto", bottom: window.innerHeight - dialog.top + 8, left: dialog.left + dialog.width / 2, width: "max-content", maxWidth: dialog.width };
  }
  const header = document.querySelector("header.top")?.getBoundingClientRect();
  if (!header || header.bottom < 0) return undefined;
  return { top: header.bottom + 10, left: "auto", right: document.documentElement.clientWidth - header.right, transform: "none", width: "max-content", maxWidth: header.width };
}

// Sense res seleccionat, la barra només es queda a la vista si no tapa el text: cal lloc a la dreta de la columna
// (al Repàs general sempre n'hi ha, perquè la pàgina no es desplaça per sota).
const roomForIdle = () => window.innerWidth >= (document.documentElement.classList.contains("review-lock") ? 900 : 1200);

const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;

// `name`: cada zona pinta amb el seu nom de ressaltat (la de l'assistent no esborra la de la pàgina, i al revés).
// `actions`: botons de més a la barra de la selecció (el Repàs general hi posa «Explica-m'ho»); reben tot el
// text seleccionat i una funció per tancar la barra.
// `always`: a l'ordinador la barra es veu sempre, també sense res seleccionat (llavors, en prémer-la, diu què cal fer).
export function HighlightZone({ items, onAdd, onRemove, children, name = HL_NAME, actions, always = false }: {
  items: GciHighlight[];
  onAdd: (text: string, part: number) => Promise<void>;
  onRemove: (id: number) => void;
  children: ReactNode;
  name?: string;
  actions?: ((selected: string, done: () => void) => ReactNode) | null;
  always?: boolean;
}) {
  const zone = useRef<HTMLDivElement>(null);
  const painted = useRef<Painted[]>([]);
  const [pending, setPending] = useState<{ text: string; part: number; already: number | null } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState(false);
  const keep = useRef<{ text: string; part: number; already: number | null } | null>(null);
  const hide = useRef<number>(undefined);

  const paint = useCallback(() => {
    const root = zone.current;
    if (!root || !supported) return;
    painted.current = paintedFor(flatten(root), items);
    (CSS as any).highlights.set(name, new (window as any).Highlight(...painted.current.map((p) => p.range)));
  }, [items, name]);

  useLayoutEffect(() => { paint(); }, [paint]);
  // Quan la zona desapareix, es treu la pintura (abans es treia a cada canvi i el subratllat nou s'esborrava).
  useEffect(() => () => { if (supported) (CSS as any).highlights.delete(name); }, [name]);
  useEffect(() => {
    const root = zone.current;
    if (!root || !supported) return;
    // El contingut pot arribar més tard (resums del servidor, «Més detalls»): es torna a pintar quan canvia.
    let timer = 0;
    const obs = new MutationObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(paint, 120); });
    obs.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { obs.disconnect(); window.clearTimeout(timer); };
  }, [paint]);

  useEffect(() => {
    function onChange() {
      const sel = window.getSelection();
      const node = sel?.anchorNode;
      const el = node && (node.nodeType === 1 ? (node as Element) : node.parentElement);
      const editable = el?.closest("input, textarea, [contenteditable=''], [contenteditable='true'], [data-no-hl]");
      const root = zone.current;
      const inside = root && node && !editable && root.contains(node) && el?.closest(".hl-zone") === root;
      window.clearTimeout(hide.current);
      if (sel && !sel.isCollapsed && sel.rangeCount && inside) {
        const flat = flatten(root);
        let span = spanOf(flat, sel.getRangeAt(0));
        if (span) {
          span = capped(flat, span);
          const needle = flat.text.slice(span.start, span.end);
          const part = occurrences(flat, needle).findIndex((at) => at === span!.start) + 1;
          const hit = painted.current.find((p) => overlaps(p, span!));
          const next = { text: readable(flat, span), part: Math.max(1, part), already: hit ? hit.id : null };
          keep.current = next;
          setPending(next);
          setPicked(null);
          setError("");
          setHint(false);
          return;
        }
      }
      hide.current = window.setTimeout(() => setPending(null), 400);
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
    const what = keep.current ?? pending;
    if (!what || what.already !== null) return;
    setBusy(true);
    setError("");
    try {
      await onAdd(what.text, what.part);
      window.getSelection()?.removeAllRanges();
      keep.current = null;
      setPending(null);
    } catch {
      setError("No s'ha pogut desar el subratllat. Torna-ho a provar.");
    } finally {
      setBusy(false);
    }
  }

  // Tot el que hi ha seleccionat (sense el límit del subratllat), per enviar-ho a l'assistent.
  function selectedText() {
    const sel = window.getSelection()?.toString().trim();
    return sel || keep.current?.text || pending?.text || "";
  }

  function dismiss() {
    window.getSelection()?.removeAllRanges();
    keep.current = null;
    setPending(null);
  }

  const showing = always || picked !== null || pending !== null;
  useEffect(() => {
    if (!hint) return;
    const timer = window.setTimeout(() => setHint(false), 3500);
    return () => window.clearTimeout(timer);
  }, [hint]);
  const [place, setPlace] = useState<CSSProperties | undefined>(undefined);
  useLayoutEffect(() => {
    if (!showing) return;
    const sync = () => setPlace(placeBar(zone.current));
    sync();
    window.addEventListener("resize", sync);
    window.addEventListener("scroll", sync, true);
    const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    size?.observe(document.body);
    return () => { size?.disconnect(); window.removeEventListener("resize", sync); window.removeEventListener("scroll", sync, true); };
  }, [showing]);

  // La barra va a part (al document), perquè surti també per sobre de les finestres com la de l'assistent.
  const bar = picked !== null ? <div className="gci-hl-bar" style={place} role="toolbar" aria-label="Subratllat">
      <button type="button" onClick={() => { onRemove(picked); setPicked(null); }}>Treu el subratllat</button>
      <button type="button" className="ghost" onClick={() => setPicked(null)}>Deixa'l</button>
    </div> : pending && (pending.already !== null
      ? <div className="gci-hl-bar already" style={place} role="alert" aria-label="Subratllador">
        <span className="gci-hl-note"><span className="gci-hl-swatch" aria-hidden="true" /> Això ja està subratllat.</span>
        <button type="button" onPointerDown={(event) => event.preventDefault()} onClick={() => { onRemove(pending.already!); dismiss(); }}>Treu-lo</button>
        <button type="button" className="ghost" onPointerDown={(event) => event.preventDefault()} onClick={dismiss}>D'acord</button>
        {actions?.(selectedText(), dismiss)}
      </div>
      : <div className="gci-hl-bar" style={place} role="toolbar" aria-label="Subratllador">
        <button type="button" disabled={busy} onPointerDown={(event) => event.preventDefault()} onClick={() => void add()}>Subratlla</button>
        {actions?.(selectedText(), dismiss)}
        {error && <span className="gci-hl-note error">{error}</span>}
      </div>);
  // Sense selecció: els mateixos botons al mateix lloc; premuts, recorden que primer cal seleccionar un text.
  const idle = !bar && always && place && roomForIdle() && <div className="gci-hl-bar idle" style={place} role="toolbar" aria-label="Subratllador"
    onPointerDownCapture={(event) => event.preventDefault()} onClickCapture={(event) => { event.stopPropagation(); setHint(true); }}>
    {hint && <span className="gci-hl-note" role="status">Selecciona primer un tros de text.</span>}
    <button type="button" title="Selecciona un text i prem per subratllar-lo">Subratlla</button>
    {actions?.("", dismiss)}
  </div>;
  return <div ref={zone} className="hl-zone" onClick={onClick}>
    {children}
    {(bar || idle) && createPortal(bar || idle, document.body)}
  </div>;
}
