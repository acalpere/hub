import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { canSpeak, speak, unlockSpeech } from "./speech";
import { Conversation, MicButton, VoiceMeter, useDictation, useTutor, type Turn } from "./TutorChat";
import { HighlightsButton } from "../highlights";

// Parelles pregunta → resposta d'una conversa (les que ja tenen resposta).
function pairs(turns: Turn[]): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  turns.forEach((t, i) => {
    const q = turns[i - 1];
    if (t.role === "assistant" && q?.role === "user") out.push({ q: q.text, a: t.text });
  });
  return out;
}

function SaveButton({ onSave }: { onSave: () => Promise<unknown> }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="link save-answer" disabled={done} onClick={() => void onSave().then(() => setDone(true))}>
      {done ? "Desada al calaix ✓" : "Desa al calaix de sastre"}
    </button>
  );
}

export interface StudyAssistantProps {
  mode: "aws" | "tfm" | "gci";
  storageKey: string;
  label: string; // nom accessible del botó i del diàleg
  logo: ReactNode;
  drawer: string; // ruta del calaix de sastre
  save: (question: string, answer: string) => Promise<unknown>;
  placeholder: string;
  hint: string; // el que es veu abans de la primera pregunta
  fabClassName?: string;
  // El que l'usuari té obert ara mateix: l'assistent hi centra les respostes.
  context?: { service: string; concept: string; label: string } | null;
  starters?: string[];
}

/**
 * Assistent de les seccions d'estudi (model: AWS). Un botó rodó «?» a baix a la dreta que obre un pop-up gran al centre
 * amb el camp per preguntar, la conversa, l'historial de la sessió i l'accés al calaix de sastre. És el mateix
 * component a totes les seccions perquè la mida, la posició i el comportament siguin idèntics.
 */
export function StudyAssistant({ mode, storageKey, label, logo, drawer, save, placeholder, hint, fabClassName = "", context = null, starters = [] }: StudyAssistantProps) {
  const chat = useTutor({ mode, storageKey, service: context?.service ?? "", concept: context?.concept ?? "" });
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "history">("chat");
  const field = useRef<HTMLTextAreaElement>(null);
  // Mode conversa: parles, quan fas una pausa s'envia sol, la resposta es llegeix en veu alta i torna a escoltar.
  const [talk, setTalk] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const pending = useRef("");
  const pause = useRef<number>(undefined);
  const silence = useRef<() => void>(() => undefined);
  const voice = useDictation((said) => {
    setInterim("");
    setText((t) => {
      const next = `${t} ${said}`.trim();
      pending.current = next;
      return next;
    });
    if (talkRef.current) {
      window.clearTimeout(pause.current);
      pause.current = window.setTimeout(() => { if (talkRef.current && pending.current.trim()) ask(pending.current); }, 1600);
    }
  }, chat.setError, (heard) => { setInterim(heard); if (heard) window.clearTimeout(pause.current); });
  const talkRef = useRef(false);
  talkRef.current = talk;
  const history = useMemo(() => pairs(chat.turns), [chat.turns]);
  const shown = interim ? `${text} ${interim}`.trim() : text;

  // El camp creix amb el text (fins a uns 6 línies, i després fa scroll).
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 130)}px`;
  }, [shown, open, tab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = before;
    };
  }, [open]);

  useEffect(() => { if (!open && voice.listening) voice.stop(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function ask(question: string) {
    if (!question.trim() || chat.busy) return;
    window.clearTimeout(pause.current);
    pending.current = "";
    if (voice.listening) voice.stop();
    chat.ask(question);
    setText("");
    setInterim("");
    setTab("chat");
  }

  // Quan arriba la resposta en mode conversa, es llegeix i després es torna a escoltar.
  const answered = useRef(chat.turns.length);
  useEffect(() => {
    const last = chat.turns[chat.turns.length - 1];
    const fresh = chat.turns.length > answered.current;
    answered.current = chat.turns.length;
    if (!talk || !fresh || last?.role !== "assistant") return;
    setSpeaking(true);
    silence.current = speak(last.text, () => {
      setSpeaking(false);
      if (talkRef.current && !voice.listening) voice.toggle();
    });
  }, [chat.turns, talk]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (talk && chat.error) setTalk(false); }, [chat.error, talk]);

  function toggleTalk() {
    if (talk) {
      setTalk(false);
      silence.current();
      setSpeaking(false);
      window.clearTimeout(pause.current);
      if (voice.listening) voice.stop();
      return;
    }
    unlockSpeech();
    setTalk(true);
    if (!voice.listening) voice.toggle();
  }
  useEffect(() => { if (!open && talk) toggleTalk(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => silence.current(), []);

  function send(e?: FormEvent) {
    e?.preventDefault();
    ask(shown);
  }

  // Enter envia; Maj+Enter fa un salt de línia a mà.
  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
  }

  // Amb el teclat d'Android obert, el diàleg ocupa només la part visible: el cap es queda al lloc i el peu (el camp de text) puja amb el teclat.
  const [vv, setVv] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const v = window.visualViewport;
    if (!open || !v) return;
    const sync = () => setVv({ top: v.offsetTop, height: v.height });
    sync();
    v.addEventListener("resize", sync);
    v.addEventListener("scroll", sync);
    return () => {
      v.removeEventListener("resize", sync);
      v.removeEventListener("scroll", sync);
      setVv(null);
    };
  }, [open]);

  return (
    <>
      <FloatingDock>
        <HighlightsButton />
        <button type="button" className={`aws-fab ${fabClassName}`.trim()} aria-label={label} onClick={() => setOpen(true)}>?</button>
      </FloatingDock>
      {open &&
        createPortal(
          <div className="dlg-backdrop" style={vv ? { top: vv.top, height: vv.height, bottom: "auto" } : undefined} onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
            <div className="dlg aws-assist" role="dialog" aria-modal="true" aria-label={label}>
              <div className="concept-head">
                {logo}
                <button type="button" className="concept-x" aria-label="Tanca" onClick={() => setOpen(false)}>×</button>
              </div>
              <div className="aws-tabs">
                <button type="button" className="link" aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>Conversa</button>
                <button type="button" className="link" aria-pressed={tab === "history"} onClick={() => setTab("history")}>Historial de la sessió ({history.length})</button>
                <Link to={drawer} className="link" onClick={() => setOpen(false)}>Calaix de sastre</Link>
                {chat.turns.length > 0 && <button type="button" className="link aws-new" onClick={() => { chat.clear(); setTab("chat"); }}>Nova conversa</button>}
              </div>
              {tab === "chat" ? (
                <div className="aws-assist-body">
                  {context && <p className="assist-context">Ara llegeixes: <strong>{context.label}</strong></p>}
                  {chat.turns.length === 0 && !chat.busy && !chat.error && <p className="muted aws-hint">{hint}</p>}
                  {chat.turns.length === 0 && !chat.busy && context && starters.length > 0 && (
                    <div className="chat-starters">{starters.map((s) => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}</div>
                  )}
                  <Conversation turns={chat.turns} busy={chat.busy} error={chat.error} onSave={async (q, a) => void (await save(q, a))} />
                </div>
              ) : (
                <div className="aws-assist-body aws-history">
                  {history.length === 0 && <p className="muted">Encara no has fet cap pregunta en aquesta sessió.</p>}
                  {[...history].reverse().map((h, i) => (
                    <details key={`${i}-${h.q}`} className="aws-hist-item">
                      <summary>{h.q}</summary>
                      <p>{h.a}</p>
                      <SaveButton onSave={() => save(h.q, h.a)} />
                    </details>
                  ))}
                </div>
              )}
              {talk && <div className={`talk-status${speaking ? " speaking" : ""}`} role="status">
                {speaking ? <>Parlant… <button type="button" className="link" onClick={() => { silence.current(); setSpeaking(false); if (!voice.listening) voice.toggle(); }}>Interromp</button></>
                  : chat.busy ? "Pensant la resposta…" : "Mode conversa: parla i, quan facis una pausa, t'ho explico en veu alta."}
              </div>}
              {voice.listening && <VoiceMeter />}
              <form className="aws-ask" onSubmit={send}>
                <textarea ref={field} autoFocus rows={1} value={shown} onChange={(e) => { setInterim(""); setText(e.target.value); }} onKeyDown={onKey} placeholder={voice.listening ? "T'escolto…" : placeholder} aria-label="Pregunta" maxLength={600} enterKeyHint="send" />
                {voice.supported && !talk && <MicButton listening={voice.listening} onClick={voice.toggle} />}
                {voice.supported && canSpeak && (
                  <button type="button" className={`talk-btn${talk ? " on" : ""}`} aria-pressed={talk} aria-label={talk ? "Acaba la conversa per veu" : "Conversa per veu: et respon parlant"} title="Conversa per veu" onClick={toggleTalk}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14a2 2 0 0 0 2 2h1v-5H6a2 2 0 0 0-2 2zM20 14a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2zM17 16v1a3 3 0 0 1-3 3h-2" /></svg>
                    <span>{talk ? "Surt" : "Conversa"}</span>
                  </button>
                )}
                <button type="submit" disabled={chat.busy || !shown.trim()}>Envia</button>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

const DOCK_KEY = "study-fab-pos";
const EDGE = 10;

/**
 * Botons flotants («?» i subratllats): sempre visibles (fixos a la pantalla, encara que facis scroll) i es poden
 * arrossegar. Per defecte van a baix a la dreta del quadre principal; on els deixes es recorda en aquest dispositiu.
 */
function FloatingDock({ children }: { children: ReactNode }) {
  const anchor = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<{ x: number; y: number } | null>(() => {
    try { const v = JSON.parse(localStorage.getItem(DOCK_KEY) || "null"); return v && Number.isFinite(v.x) && Number.isFinite(v.y) ? v : null; } catch { return null; }
  });
  const [home, setHome] = useState<{ x: number; y: number } | null>(null);
  const [, setTick] = useState(0);
  const drag = useRef<{ id: number; dx: number; dy: number; x0: number; y0: number; moved: boolean } | null>(null);
  const swallow = useRef(false);

  // Lloc per defecte: la vora dreta del contingut (la marca l'element ocult `anchor`), a baix de la pantalla.
  useLayoutEffect(() => {
    function place() {
      const a = anchor.current?.getBoundingClientRect();
      const d = dock.current?.getBoundingClientRect();
      if (!a || !d) return;
      const vw = document.documentElement.clientWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      setHome({ x: Math.min(a.right, vw - EDGE) - d.width, y: vh - d.height - 16 });
      setTick((t) => t + 1); // torna a encaixar la posició desada si la pantalla ha canviat
    }
    place();
    const ro = new ResizeObserver(place);
    if (anchor.current) ro.observe(anchor.current);
    if (dock.current) ro.observe(dock.current);
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    return () => { ro.disconnect(); window.removeEventListener("resize", place); window.visualViewport?.removeEventListener("resize", place); };
  }, []);

  function clamp(p: { x: number; y: number }) {
    const d = dock.current?.getBoundingClientRect();
    const w = d?.width ?? 40, h = d?.height ?? 40;
    const vw = document.documentElement.clientWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    return { x: Math.max(EDGE, Math.min(vw - w - EDGE, p.x)), y: Math.max(EDGE, Math.min(vh - h - EDGE, p.y)) };
  }

  // Arrossegar: el moviment se segueix a tota la finestra (el dit surt de seguida del botó). Si no s'ha mogut, és un clic.
  function onPointerDown(event: React.PointerEvent) {
    if (event.button !== 0) return;
    const d = dock.current!.getBoundingClientRect();
    const g = { id: event.pointerId, dx: event.clientX - d.left, dy: event.clientY - d.top, x0: event.clientX, y0: event.clientY, moved: false };
    drag.current = g;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== g.id) return;
      if (!g.moved && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 6) return;
      g.moved = true;
      e.preventDefault();
      setSaved(clamp({ x: e.clientX - g.dx, y: e.clientY - g.dy }));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== g.id) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      drag.current = null;
      if (!g.moved) return;
      swallow.current = true; // el clic que ve després d'arrossegar no ha d'obrir res
      window.setTimeout(() => { swallow.current = false; }, 50);
      setSaved((p) => { if (p) try { localStorage.setItem(DOCK_KEY, JSON.stringify(p)); } catch { /* sense emmagatzematge */ } return p; });
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  const at = saved ? clamp(saved) : home;
  return <>
    <div ref={anchor} className="aws-fab-dock" aria-hidden="true" />
    {createPortal(
      <div ref={dock} className="study-dock" style={at ? { left: at.x, top: at.y } : { right: 16, bottom: 16 }}
        onPointerDown={onPointerDown}
        onClickCapture={(event) => { if (swallow.current) { event.stopPropagation(); event.preventDefault(); swallow.current = false; } }}
        title="Arrossega'l on vulguis">
        {children}
      </div>,
      document.body,
    )}
  </>;
}
