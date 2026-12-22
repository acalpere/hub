import { useEffect, useRef, useState, type RefObject } from "react";
import { MAX_CLIP, sendClip, short, type Clip, type ClipThen } from "../components/clips";

type Box = { left: number; top: number; right: number; bottom: number };
const MAX_SIDE = 1400; // costat més llarg de la imatge retallada que s'envia

/**
 * «Retalla», com una captura de pantalla: amb la creueta marques un rectangle sobre la memòria i et quedes amb
 * tot el que hi cau a dins (les línies de text i, si agafa un tros de figura, aquest tros com a imatge).
 * Després tries «Explica-m'ho», «En veu» o «Al xat», o arrossegues el rectangle fins a l'assistent.
 */
export function CropTool({ on, area, onDone }: { on: boolean; area: RefObject<HTMLElement | null>; onDone: () => void }) {
  const [box, setBox] = useState<Box | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  // Mentre arrossegues el retall fet cap a l'assistent: on és el punter i si ja hi és a sobre.
  const [drag, setDrag] = useState<{ x: number; y: number; over: boolean } | null>(null);
  const over = drag?.over ?? false;

  useEffect(() => { if (!on) { setBox(null); setClip(null); setDrag(null); } }, [on]);
  useEffect(() => {
    if (!over) return;
    const target = document.querySelector(".review-chat .chat-box");
    target?.classList.add("crop-over");
    return () => target?.classList.remove("crop-over");
  }, [over]);

  useEffect(() => {
    const root = area.current;
    if (!on || !root) return;
    function down(e: PointerEvent) {
      if (e.button !== 0) return;
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      setClip(null);
      setBox({ left: e.clientX, top: e.clientY, right: e.clientX, bottom: e.clientY });
      root!.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent) {
      const s = start.current;
      if (!s || s.id !== e.pointerId) return;
      e.preventDefault();
      setBox({ left: Math.min(s.x, e.clientX), top: Math.min(s.y, e.clientY), right: Math.max(s.x, e.clientX), bottom: Math.max(s.y, e.clientY) });
    }
    function up(e: PointerEvent) {
      const s = start.current;
      if (!s || s.id !== e.pointerId) return;
      start.current = null;
      const b = { left: Math.min(s.x, e.clientX), top: Math.min(s.y, e.clientY), right: Math.max(s.x, e.clientX), bottom: Math.max(s.y, e.clientY) };
      if (b.right - b.left < 8 || b.bottom - b.top < 8) { setBox(null); return; }
      setBox(b);
      setClip(capture(root!, b));
    }
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    // Si fas scroll, el rectangle ja no correspon al que hi ha a sota: es treu.
    const scrolled = () => { if (!start.current) { setBox(null); setClip(null); } };
    root.addEventListener("scroll", scrolled, { passive: true });
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onDone(); };
    window.addEventListener("keydown", esc);
    return () => {
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("scroll", scrolled);
      window.removeEventListener("keydown", esc);
    };
  }, [on, area, onDone]);

  if (!on || !box) return null;
  const go = (then?: ClipThen) => () => { if (clip) sendClip(clip, then); setBox(null); setClip(null); onDone(); };
  const empty = clip && clip.kind === "crop" && !clip.text && !clip.image;
  const ready = !!clip && !empty;
  const overChat = (e: React.PointerEvent) => !!document.elementFromPoint(e.clientX, e.clientY)?.closest(".review-chat");
  const image = clip?.kind === "crop" ? clip.image : undefined;
  const below = box.bottom + 56 < window.innerHeight;
  return <>
    <div className={`crop-box${ready ? " ready" : ""}`} style={{ left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top }}
      title={ready ? "Arrossega'l fins a l'assistent" : undefined}
      onPointerDown={(e) => { if (!ready || e.button !== 0) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ x: e.clientX, y: e.clientY, over: false }); }}
      onPointerMove={(e) => { if (drag) setDrag({ x: e.clientX, y: e.clientY, over: overChat(e) }); }}
      onPointerUp={(e) => { if (!drag) return; setDrag(null); if (overChat(e)) go()(); }}
      onPointerCancel={() => setDrag(null)} />
    {drag && <div className="crop-ghost" style={{ left: drag.x + 10, top: drag.y + 10 }}>
      {image ? <img src={image} alt="" /> : <span>{clip?.kind === "crop" ? short(clip.text, 80) : ""}</span>}
    </div>}
    {clip && !drag && (
      <div className="crop-bar" style={{ left: Math.max(8, Math.min(box.left, window.innerWidth - 330)), top: below ? box.bottom + 8 : Math.max(8, box.top - 52) }}>
        {empty ? <span className="crop-empty">Aquí no hi ha res: torna-ho a provar</span> : <>
          <button type="button" onClick={go("text")}>Explica-m'ho</button>
          <button type="button" onClick={go("voice")}>🔊 En veu</button>
          <button type="button" onClick={go()}>📎 Al xat</button>
        </>}
        <button type="button" className="crop-x" aria-label="Treu el rectangle" onClick={() => { setBox(null); setClip(null); }}>×</button>
      </div>
    )}
  </>;
}

const hits = (r: DOMRect | Box, b: Box) => r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom;

function capture(root: HTMLElement, b: Box): Clip {
  // Text: les paraules el centre de les quals cau dins del rectangle, en ordre de lectura.
  const words: string[] = [];
  let lastBlock: Element | null = null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      const el = n.parentElement;
      if (!el || !n.textContent?.trim() || el.closest("[data-no-hl], button, .crop-bar")) return NodeFilter.FILTER_REJECT;
      return hits(el.getBoundingClientRect(), b) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    const block = node.parentElement?.closest("p, li, h1, h2, h3, h4, td, th, figcaption, pre, blockquote") ?? null;
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      if (cx < b.left || cx > b.right || cy < b.top || cy > b.bottom) continue;
      if (lastBlock && block !== lastBlock && words.length) words.push("\n");
      lastBlock = block;
      words.push(m[0]);
    }
  }
  const text = words.join(" ").replace(/ ?\n ?/g, "\n").trim().slice(0, MAX_CLIP);

  // Figures: el tros de cada imatge que cau dins del rectangle (la primera que hi toqui).
  let image: string | undefined;
  let label = short(text, 60);
  for (const img of Array.from(root.querySelectorAll("img"))) {
    const r = img.getBoundingClientRect();
    if (!hits(r, b) || !img.complete || !img.naturalWidth) continue;
    const x0 = Math.max(b.left, r.left), y0 = Math.max(b.top, r.top), x1 = Math.min(b.right, r.right), y1 = Math.min(b.bottom, r.bottom);
    if (x1 - x0 < 12 || y1 - y0 < 12) continue;
    const sx = img.naturalWidth / r.width, sy = img.naturalHeight / r.height;
    const w = (x1 - x0) * sx, h = (y1 - y0) * sy;
    const k = Math.min(1, MAX_SIDE / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * k));
    canvas.height = Math.max(1, Math.round(h * k));
    const ctx = canvas.getContext("2d");
    if (!ctx) break;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, (x0 - r.left) * sx, (y0 - r.top) * sy, w, h, 0, 0, canvas.width, canvas.height);
    try { image = canvas.toDataURL("image/png"); } catch { image = undefined; }
    label = img.alt ? short(img.alt, 60) : "una figura";
    break;
  }
  return { kind: "crop", text, image, label: label || "un tros de la memòria" };
}
