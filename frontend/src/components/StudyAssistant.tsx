import { figureSrc } from "../tfm/Figures";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router";
import type { StudyMode } from "../api";
import { canSpeak, speak, unlockSpeech } from "./speech";
import { Conversation, MicButton, VoiceMeter, useDictation, useTutor, type Turn } from "./TutorChat";
import { AssistantHighlighter, HighlightsButton, useHighlightStore } from "../highlights";
import { CLIP_EVENT, FIGURE_MIME, MAX_CLIP, short, withClips, type Clip, type ClipThen, type Look } from "./clips";
import { SpendingNote } from "./SpendingNote";
import { selectionActions } from "./SelectionActions";
import { lastPair, pairAt, selectedElement, selectionCard, type DrawerCard } from "./drawer";

// Parelles pregunta → resposta d'una conversa (les que ja tenen resposta).
function pairs(turns: Turn[]): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  turns.forEach((t, i) => {
    const q = turns[i - 1];
    if (t.role === "assistant" && q?.role === "user") out.push({ q: q.shown ?? q.text, a: t.text });
  });
  return out;
}

function SaveButton({ done, onSave }: { done: boolean; onSave: () => void }) {
  return (
    <button type="button" className="link save-answer" onPointerDown={(e) => e.preventDefault()} onClick={onSave}>
      {done ? "Desada al calaix ✓" : "Desa al calaix de sastre"}
    </button>
  );
}

const EXPLAIN = "Explica'm millor això que he seleccionat: què vol dir, per què és important i un exemple concret.";

export interface StudyAssistantProps {
  mode: StudyMode;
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
  extras?: (answer: string) => ReactNode; // sota cada resposta (el TFM hi posa les figures que anomena)
  // Pregunta que es fa amb «Explica-m'ho» si no n'has escrit cap, i d'on surt el text seleccionat.
  explain?: string;
  source?: string;
  // Dins de la pàgina (Repàs general) en lloc d'un pop-up: sempre obert.
  inline?: boolean;
  onClose?: () => void; // amb `inline`, la X de dalt a la dreta crida això (p. ex. el Repàs general amaga l'assistent)
}

/**
 * Assistent de les seccions d'estudi (model: AWS). Un botó rodó «?» a baix a la dreta que obre un pop-up gran al centre
 * amb el camp per preguntar, la conversa, l'historial de la sessió i l'accés al calaix de sastre. És el mateix
 * component a totes les seccions perquè la mida, la posició i el comportament siguin idèntics. També posa a la barra
 * de selecció «Explica-m'ho», «En veu» i «Al xat»: una secció d'estudi nova ho té tot només de fer-lo servir.
 */
export function StudyAssistant({ mode, storageKey, label, logo, drawer, save, placeholder, hint, fabClassName = "", context = null, starters = [], extras, explain = EXPLAIN, source = "", inline = false, onClose }: StudyAssistantProps) {
  const chat = useTutor({ mode, storageKey, service: context?.service ?? "", concept: context?.concept ?? "" });
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [opened, setOpen] = useState(false);
  const open = inline || opened;
  // Ampliat: ocupa tot l'espai des de sota del títol de la pàgina («TFM Repàs general») fins a baix.
  const [wide, setWide] = useState(false);
  const wideBox = useWideBox(open && wide);
  // Trossos de text adjunts a la propera pregunta.
  const [clips, setClips] = useState<Clip[]>([]);
  const [dropping, setDropping] = useState(false);
  const [tab, setTab] = useState<"chat" | "history">("chat");
  const field = useRef<HTMLTextAreaElement>(null);
  // Mode conversa: parles, quan fas una pausa s'envia sol, la resposta es llegeix en veu alta i torna a escoltar.
  const [talk, setTalk] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const pending = useRef("");
  const pause = useRef<number>(undefined);
  const silence = useRef<() => void>(() => undefined);
  const talkRef = useRef(false);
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

  // Esc: si és ampliat, primer torna a la mida normal; si no, tanca el pop-up.
  const wideRef = useRef(wide);
  wideRef.current = wide;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (wideRef.current) setWide(false);
      else if (!inline) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, inline]);
  useEffect(() => { if (!open) setWide(false); }, [open]);

  useEffect(() => {
    if (!open || inline) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [open]);

  useEffect(() => { if (!open && voice.listening) voice.stop(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Resposta en veu: `listenNext` fa que la propera resposta es llegeixi en veu alta (botó «10» → Escolta).
  // Una explicació llarga («parla'm 20 minuts de…») es fa a parts: quan acaba de llegir-ne una, demana la següent.
  const listenNext = useRef(false);
  const long = useRef<{ target: number; spent: number; part: number; topic: string } | null>(null);
  const [speakingAt, setSpeakingAt] = useState<number | null>(null);
  const [choosing, setChoosing] = useState(false); // el botó «10» pregunta si ho vols escoltar o llegir
  const VOICE_STYLE = "Ho escoltaré en veu alta: escriu en prosa natural, sense taules, títols, llistes amb símbols ni emojis; per enumerar, digues «primer», «segon»…";

  function minutesIn(question: string): number {
    const m = question.match(/(\d{1,3})\s*(?:min\b|minut)/i);
    const n = m ? Number(m[1]) : 0;
    return n >= 2 && n <= 120 ? n : 0;
  }

  function ask(question: string, opts: { listen?: boolean; shown?: string; with?: Clip[] } = {}) {
    const attached = opts.with ?? clips;
    if ((!question.trim() && !attached.length) || chat.busy) return;
    let images: string[] = [];
    let look: Look | undefined;
    if (attached.length) {
      const composed = withClips(question, attached, explain, source || pageName());
      question = composed.sent;
      opts = { ...opts, shown: composed.shown };
      images = composed.images;
      look = composed.look;
      setClips([]);
    }
    window.clearTimeout(pause.current);
    pending.current = "";
    if (voice.listening) voice.stop();
    stopSpeaking();
    const aloud = talkRef.current || !!opts.listen;
    if (opts.listen) listenNext.current = true;
    let sent = question;
    const minutes = aloud ? minutesIn(question) : 0;
    long.current = null;
    if (minutes) {
      long.current = { target: minutes * 60_000, spent: 0, part: 1, topic: question };
      sent = `${question}\n\n(Explicació llarga d'uns ${minutes} minuts escoltada en veu alta, que faràs per parts. Aquesta és la part 1: unes 550 paraules, comença pel més important i no acabis amb un resum. ${VOICE_STYLE})`;
    } else if (aloud) {
      sent = `${question}\n\n(${VOICE_STYLE})`;
    }
    chat.ask(sent, sent !== question ? (opts.shown ?? question) : opts.shown, images, look);
    setText("");
    setInterim("");
    setTab("chat");
  }

  // «Nova conversa»: calla, deixa d'escoltar i comença de zero (també esborra la que es desava a la sessió).
  function newConversation() {
    long.current = null;
    listenNext.current = false;
    stopSpeaking();
    window.clearTimeout(pause.current);
    if (talk) setTalk(false);
    talkRef.current = false;
    if (voice.listening) voice.stop();
    setText("");
    setInterim("");
    pending.current = "";
    chat.clear();
    setTab("chat");
    field.current?.focus();
  }

  function stopSpeaking() {
    silence.current();
    silence.current = () => undefined;
    setSpeaking(false);
    setSpeakingAt(null);
  }

  // Llegeix en veu alta la resposta `i`; en acabar, segueix l'explicació llarga o torna a escoltar (si xerres).
  function speakAnswer(i: number, auto = false) {
    const turn = chat.turns[i];
    if (!turn) return;
    if (voice.listening) voice.stop();
    const started = Date.now();
    setSpeaking(true);
    setSpeakingAt(i);
    silence.current();
    let stopped = false;
    const cancel = speak(turn.text, () => {
      if (stopped) return;
      setSpeaking(false);
      setSpeakingAt(null);
      silence.current = () => undefined;
      if (!auto) return;
      const plan = long.current;
      if (plan) {
        const took = Date.now() - started;
        plan.spent += took;
        // Cada part dura uns 3-4 minuts; si una part s'ha «llegit» en pocs segons, la veu no funciona: s'atura.
        const maxParts = Math.ceil(plan.target / 180_000) + 1;
        if (took > 10_000 && plan.part < maxParts && plan.spent < plan.target - 45_000) {
          plan.part += 1;
          const left = Math.round((plan.target - plan.spent) / 60_000);
          chat.ask(
            `Continua l'explicació de «${plan.topic}» just on l'has deixada (part ${plan.part}), sense repetir res del que ja has dit: unes 550 paraules més${left <= 4 ? " i aquesta vegada tanca-la amb un resum breu" : ""}. ${VOICE_STYLE}`,
            `▸ Continua (part ${plan.part}, queden uns ${Math.max(1, left)} min)`,
          );
          return;
        }
        long.current = null;
      }
      if (talkRef.current && !voice.listening) voice.toggle(); // la conversa queda oberta: pots replicar
    });
    silence.current = () => { stopped = true; cancel(); };
  }

  function listenTo(i: number) {
    if (speakingAt === i) { long.current = null; stopSpeaking(); return; }
    unlockSpeech();
    speakAnswer(i);
  }

  // Quan arriba una resposta i toca escoltar-la (xerrant, «Escolta» o una explicació llarga), es llegeix.
  const answered = useRef(chat.turns.length);
  useEffect(() => {
    const last = chat.turns[chat.turns.length - 1];
    const fresh = chat.turns.length > answered.current;
    answered.current = chat.turns.length;
    if (!fresh || last?.role !== "assistant") return;
    if (!talk && !listenNext.current && !long.current) return;
    listenNext.current = false;
    speakAnswer(chat.turns.length - 1, true);
  }, [chat.turns, talk]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (chat.error) { long.current = null; listenNext.current = false; if (talk) setTalk(false); } }, [chat.error, talk]);

  // «Xerrar»: parles i et respon en veu. Si ja hi ha una pregunta escrita al quadre, la respon directament.
  function toggleTalk() {
    if (talk) {
      setTalk(false);
      long.current = null;
      stopSpeaking();
      window.clearTimeout(pause.current);
      if (voice.listening) voice.stop();
      return;
    }
    unlockSpeech();
    setTalk(true);
    talkRef.current = true;
    if (shown.trim() || clips.length) { ask(shown); return; }
    if (!voice.listening) voice.toggle();
  }

  // El títol de la pàgina oberta (p. ex. «EC2»), perquè el tutor sàpiga d'on surt el fragment.
  function pageName() {
    const title = context?.label || (document.querySelector("main h1")?.textContent ?? "").trim();
    return title ? `de la pàgina «${short(title, 120)}»` : "";
  }

  // Botons de la barra de selecció, iguals a totes les seccions d'estudi.
  const { setActions } = useHighlightStore();
  useEffect(() => {
    setActions(selectionActions((text) => keepRef.current(selectionCard(text, turnsRef.current, selectedElement()))));
    return () => setActions(null);
  }, [setActions]);

  // Calaix de sastre: es desa una sola pregunta amb la seva resposta (per defecte, l'última) o només el text seleccionat.
  const [kept, setKept] = useState<Set<string>>(new Set());
  const [note, setNote] = useState("");
  const noteTimer = useRef<number>(undefined);
  const saving = useRef(new Set<string>());
  const idOf = (card: DrawerCard | null) => (card ? JSON.stringify([card.q, card.a]) : "");
  const isKept = (card: DrawerCard | null) => kept.has(idOf(card));
  async function keep(card: DrawerCard | null, done = "Desada al calaix ✓"): Promise<boolean> {
    if (!card) return false;
    const id = idOf(card);
    if (saving.current.has(id)) return false;
    if (!kept.has(id)) { // un segon toc no en fa una còpia
      saving.current.add(id);
      try {
        await save(card.q, card.a);
        setKept((k) => new Set(k).add(id));
      } catch {
        chat.setError("No s'ha pogut desar al calaix. Torna-ho a provar.");
        return false;
      } finally {
        saving.current.delete(id);
      }
    }
    setNote(done);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(""), 2500);
    return true;
  }
  useEffect(() => () => window.clearTimeout(noteTimer.current), []);
  const keepRef = useRef(keep);
  keepRef.current = keep;
  const turnsRef = useRef(chat.turns);
  turnsRef.current = chat.turns;
  // Els botons «Desa al calaix»: si hi ha text seleccionat dins de `area`, es desa només aquell text.
  function keepFrom(card: DrawerCard | null, area: string) {
    const at = selectedElement();
    const picked = at?.closest(area) ? selectionCard(window.getSelection()?.toString() ?? "", chat.turns, at) : null;
    if (picked) window.getSelection()?.removeAllRanges();
    void keep(picked ?? card, picked ? "Selecció desada ✓" : undefined);
  }

  // Un tros de text arriba al xat (botó o arrossegat). Amb `then`, es pregunta de seguida en text o en veu.
  function attach(clip: Clip, then?: ClipThen) {
    if (clip.kind === "text" && !clip.text.trim()) return;
    if (clip.kind === "crop" && !clip.text.trim() && !clip.image) return;
    const next = [...clips.filter((c) => JSON.stringify(c) !== JSON.stringify(clip)), clip].slice(-3);
    setOpen(true);
    setTab("chat");
    // Si encara respon l'anterior, el tros queda adjunt i no es perd.
    if (!then || chat.busy) { setClips(next); field.current?.focus(); return; }
    if (then === "voice") { unlockSpeech(); ask(shown, { listen: true, with: next }); }
    else ask(shown, { with: next });
  }
  const attachRef = useRef(attach);
  attachRef.current = attach;
  useEffect(() => {
    const on = (e: Event) => { const d = (e as CustomEvent<{ clip: Clip; then?: ClipThen }>).detail; attachRef.current(d.clip, d.then); };
    window.addEventListener(CLIP_EVENT, on);
    return () => window.removeEventListener(CLIP_EVENT, on);
  }, []);
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDropping(false);
    const figure = e.dataTransfer.getData(FIGURE_MIME);
    if (figure) { try { attach(JSON.parse(figure) as Clip); } catch { /* format desconegut */ } return; }
    const dropped = e.dataTransfer.getData("text/plain").trim();
    if (dropped) attach({ kind: "text", text: dropped.slice(0, MAX_CLIP) });
  }
  useEffect(() => { if (!open) { long.current = null; stopSpeaking(); if (talk) toggleTalk(); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => silence.current(), []);

  // Botó «10»: els 10 conceptes clau del que hi ha escrit al quadre o, si és buit, del que estàs llegint.
  // Si la pàgina no diu què llegeixes, es fa servir el títol de la pàgina (p. ex. «EC2»).
  const pageTitle = open ? (document.querySelector("main h1")?.textContent ?? "").trim() : "";
  const tenTopic = (shown.trim() || context?.label || pageTitle).trim();
  function askTen(listen: boolean) {
    setChoosing(false);
    if (!tenTopic) { chat.setError("Escriu al quadre de quin servei o concepte vols els 10 conceptes clau."); return; }
    if (listen) unlockSpeech();
    ask(
      `Explica'm els 10 conceptes clau de «${tenTopic}» que he de dominar: numerats de l'1 al 10, cadascun amb el nom i 2 o 3 frases clares (què és i per què importa a l'examen).`,
      { listen, shown: `10 conceptes clau: ${tenTopic}${listen ? " (escoltar)" : ""}` },
    );
  }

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

  const panel = (
            <div className={`dlg aws-assist${inline ? " inline" : ""}${wide ? " wide" : ""}`} style={wide && wideBox ? { top: wideBox.top - (inline ? 0 : vv?.top ?? 0), height: wideBox.height } : undefined} role={inline ? "region" : "dialog"} aria-modal={inline ? undefined : true} aria-label={label}>
              <div className="concept-head">
                <SpendingNote active={open} settled={!chat.busy && !speaking} />
                {logo}
                <button type="button" className="concept-x concept-wide" aria-pressed={wide} aria-label={wide ? "Torna a la mida normal" : "Amplia l'assistent"} title={wide ? "Torna a la mida normal" : "Amplia l'assistent"} onClick={() => setWide((w) => !w)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={wide ? "M20 4l-6 6M14 5v5h5M4 20l6-6M5 14h5v5" : "M14 10l6-6M15 4h5v5M10 14l-6 6M4 15v5h5"} /></svg>
                </button>
                {(!inline || onClose) && <button type="button" className="concept-x" aria-label="Tanca" title="Tanca l'assistent" onClick={() => { setWide(false); if (inline) onClose?.(); else setOpen(false); }}>×</button>}
              </div>
              <div className="aws-tabs">
                <button type="button" className="link" aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>Conversa</button>
                <button type="button" className="link" aria-pressed={tab === "history"} onClick={() => setTab("history")}>Historial de la sessió ({history.length})</button>
                {history.length > 0 && <button type="button" className="link" aria-live="polite" title="Desa l'última pregunta i la seva resposta, o el text que tinguis seleccionat"
                  onPointerDown={(e) => e.preventDefault()} onClick={() => keepFrom(lastPair(chat.turns), ".aws-assist")}>{note || "Desa al calaix"}</button>}
                <Link to={drawer} className="link" onClick={() => setOpen(false)}>Obre el calaix</Link>
                {chat.turns.length > 0 && <button type="button" className="link aws-new" onClick={newConversation}>Nova conversa</button>}
              </div>
              <AssistantHighlighter>{tab === "chat" ? (
                <div className="aws-assist-body">
                  {context && <p className="assist-context">Ara llegeixes: <strong>{context.label}</strong></p>}
                  {chat.turns.length === 0 && !chat.busy && !chat.error && <p className="muted aws-hint">{hint}</p>}
                  {chat.turns.length === 0 && !chat.busy && context && starters.length > 0 && (
                    <div className="chat-starters">{starters.map((s) => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}</div>
                  )}
                  <Conversation turns={chat.turns} busy={chat.busy} partial={chat.partial} error={chat.error} onSave={(i) => keepFrom(pairAt(chat.turns, i), `[data-turn="${i}"]`)} isSaved={(i) => isKept(pairAt(chat.turns, i))} onListen={canSpeak ? listenTo : undefined} speakingAt={speakingAt} extras={extras} />
                </div>
              ) : (
                <div className="aws-assist-body aws-history">
                  {history.length === 0 && <p className="muted">Encara no has fet cap pregunta en aquesta sessió.</p>}
                  {[...history].reverse().map((h, i) => (
                    <details key={`${i}-${h.q}`} className="aws-hist-item">
                      <summary>{h.q}</summary>
                      <p>{h.a}</p>
                      <SaveButton done={isKept(h)} onSave={() => keepFrom(h, ".aws-hist-item[open]")} />
                    </details>
                  ))}
                </div>
              )}</AssistantHighlighter>
              {(talk || speaking || long.current) && <div className={`talk-status${speaking ? " speaking" : ""}`} role="status">
                {speaking ? <>Parlant{long.current ? ` (part ${long.current.part})` : ""}… <button type="button" className="link" onClick={() => { long.current = null; stopSpeaking(); if (talk && !voice.listening) voice.toggle(); }}>{talk ? "Interromp i parla tu" : "Atura"}</button></>
                  : chat.busy ? "Pensant la resposta…" : talk ? "Conversa en veu: parla i, quan facis una pausa, et responc parlant i per escrit." : ""}
              </div>}
              {choosing && <div className="ten-choice" role="group" aria-label="Com vols els 10 conceptes clau?">
                {tenTopic ? <>
                  <span>10 conceptes clau de <strong>{tenTopic}</strong>:</span>
                  {canSpeak && <button type="button" onClick={() => askTen(true)}>▶ Escoltar</button>}
                  <button type="button" onClick={() => askTen(false)}>Llegir</button>
                </> : <span>Escriu al quadre de quin servei o concepte vols els 10 conceptes clau i torna a prémer «10».</span>}
                <button type="button" className="link" onClick={() => setChoosing(false)}>Cancel·la</button>
              </div>}
              {/* Com el xat de Claude: el quadre a dalt i, a sota, el micròfon (dicta al quadre), la conversa en veu, el «10» i enviar. */}
              <form className={`aws-ask chat-box${dropping ? " dropping" : ""}`} onSubmit={send}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; setDropping(true); }}
                onDragLeave={() => setDropping(false)} onDrop={onDrop}>
                {clips.length > 0 && <div className="chat-clips">
                  {clips.map((clip, i) => (
                    <span key={i} className="chat-clip">
                      {clip.kind === "figure" ? <><img src={figureSrc(clip.file)} alt="" /><span>Figura {clip.id}</span></>
                        : clip.kind === "crop" ? <>{clip.image && <img src={clip.image} alt="" />}<span>{clip.text ? `«${short(clip.text, 110)}»` : `Retall: ${clip.label}`}</span></>
                        : <span>«{short(clip.text, 110)}»</span>}
                      <button type="button" aria-label="Treu-lo" title="Treu-lo" onClick={() => setClips((c) => c.filter((_, j) => j !== i))}>×</button>
                    </span>
                  ))}
                </div>}
                {dropping && <p className="chat-drop-hint">Deixa-ho anar aquí</p>}
                <textarea ref={field} autoFocus={!inline} rows={1} value={shown} onChange={(e) => { setInterim(""); setText(e.target.value); }} onKeyDown={onKey} placeholder={voice.listening ? "T'escolto…" : clips.length ? "Què vols saber d'això? (o envia per «explica'm-ho»)" : placeholder} aria-label="Pregunta" maxLength={600} enterKeyHint="send" />
                <div className="chat-box-tools">
                  {voice.supported && !talk && <MicButton listening={voice.listening} onClick={voice.toggle} />}
                  {voice.supported && canSpeak && (
                    <button type="button" className={`talk-btn${talk ? " on" : ""}`} aria-pressed={talk} aria-label={talk ? "Acaba la conversa en veu" : shown.trim() ? "Conversa en veu: et respon parlant la pregunta del quadre" : "Conversa en veu: parles i et respon parlant"} title="Conversa en veu" onClick={toggleTalk}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14a2 2 0 0 0 2 2h1v-5H6a2 2 0 0 0-2 2zM20 14a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2zM17 16v1a3 3 0 0 1-3 3h-2" /></svg>
                      <span>{talk ? "Acaba" : "Conversa"}</span>
                    </button>
                  )}
                  <button type="button" className={`ten-btn${choosing ? " on" : ""}`} aria-label="Els 10 conceptes clau" title={tenTopic ? `Els 10 conceptes clau de ${tenTopic}` : "Els 10 conceptes clau (escriu de què al quadre)"} disabled={chat.busy} onClick={() => setChoosing((c) => !c)}>10</button>
                  <span className="chat-box-fill">{voice.listening && <VoiceMeter inline />}</span>
                  <button type="submit" className="send-btn" aria-label="Envia" title="Envia" disabled={chat.busy || (!shown.trim() && !clips.length)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                  </button>
                </div>
              </form>
            </div>
  );
  if (inline) return panel;
  return (
    <>
      <FloatingDock>
        <HighlightsButton />
        <button type="button" className={`aws-fab ${fabClassName}`.trim()} aria-label={label} onClick={() => setOpen(true)}>?</button>
      </FloatingDock>
      {open &&
        createPortal(
          <div className="dlg-backdrop" style={vv ? { top: vv.top, height: vv.height, bottom: "auto" } : undefined} onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
            {panel}
          </div>,
          document.body,
        )}
    </>
  );
}

const WIDE_GAP = 10;
const WIDE_MIN = 340; // amb el teclat del mòbil obert, abans tapa el títol que no pas quedar-se sense lloc

// L'espai que ocupa l'assistent ampliat: de sota del títol de la pàgina (o de la capçalera, si el títol ha quedat
// amunt en fer scroll) fins a baix de la part visible de la pantalla.
function useWideBox(on: boolean) {
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  useLayoutEffect(() => {
    if (!on) { setBox(null); return; }
    function fit() {
      const v = window.visualViewport;
      const bottom = v ? v.offsetTop + v.height : window.innerHeight;
      const edge = (selector: string) => document.querySelector(selector)?.getBoundingClientRect().bottom ?? 0;
      const wanted = Math.max(edge("header.top"), edge(".aws-crumbs")) + WIDE_GAP;
      const top = Math.max((v?.offsetTop ?? 0) + WIDE_GAP, Math.min(wanted, bottom - WIDE_MIN));
      setBox({ top, height: bottom - top - WIDE_GAP });
    }
    fit();
    const v = window.visualViewport;
    window.addEventListener("resize", fit);
    v?.addEventListener("resize", fit);
    v?.addEventListener("scroll", fit);
    const ro = new ResizeObserver(fit);
    ro.observe(document.body);
    return () => {
      window.removeEventListener("resize", fit);
      v?.removeEventListener("resize", fit);
      v?.removeEventListener("scroll", fit);
      ro.disconnect();
    };
  }, [on]);
  return box;
}

const EDGE = 10;

/**
 * Botons flotants («?» i subratllats): sempre visibles (fixos a la pantalla, encara que facis scroll) i es poden
 * arrossegar. Per defecte van a baix a la dreta del quadre principal; on els deixes es recorda en aquest dispositiu.
 */
function FloatingDock({ children }: { children: ReactNode }) {
  const anchor = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  // On l'arrossegues no es recorda: en tornar a obrir la web, torna al seu lloc (a baix a la dreta).
  const [saved, setSaved] = useState<{ x: number; y: number } | null>(null);
  // Lloc per defecte, mesurat des de la dreta i des de baix: així queda sempre enganxat a baix de la pantalla.
  const [home, setHome] = useState<{ right: number } | null>(null);
  // Quan el peu de la web entra a la pantalla, el botó puja i queda just a sobre de la seva línia.
  const [lift, setLift] = useState(16);
  useEffect(() => {
    function onScroll() {
      const foot = document.querySelector(".foot")?.getBoundingClientRect();
      const vh = window.innerHeight;
      setLift(foot && foot.top < vh ? Math.max(16, vh - foot.top + 12) : 16);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const ro = new ResizeObserver(onScroll);
    ro.observe(document.body);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); ro.disconnect(); };
  }, []);
  const { pathname } = useLocation();
  // En canviar de pàgina torna a baix: si l'has mogut per veure alguna cosa, no es queda a mitja pantalla.
  useEffect(() => { setSaved(null); }, [pathname]);
  const [, setTick] = useState(0);
  const drag = useRef<{ id: number; dx: number; dy: number; x0: number; y0: number; moved: boolean } | null>(null);
  const swallow = useRef(false);

  // Lloc per defecte: a baix de la pantalla, alineat amb l'extrem dret de la línia de la capçalera (i del peu).
  useLayoutEffect(() => {
    function place() {
      const a = (document.querySelector(".top") ?? anchor.current)?.getBoundingClientRect();
      if (!a) return;
      const vw = document.documentElement.clientWidth;
      setHome({ right: Math.max(EDGE, vw - a.right) });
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
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  return <>
    <div ref={anchor} className="aws-fab-dock" aria-hidden="true" />
    {createPortal(
      <div ref={dock} className="study-dock" style={saved ? { left: clamp(saved).x, top: clamp(saved).y } : { right: home?.right ?? 16, bottom: lift }}
        onPointerDown={onPointerDown}
        onClickCapture={(event) => { if (swallow.current) { event.stopPropagation(); event.preventDefault(); swallow.current = false; } }}
        title="Arrossega'l on vulguis">
        {children}
      </div>,
      document.body,
    )}
  </>;
}
