import { figureSrc } from "../tfm/Figures";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { api, streamTutor, warmTutor, type StudyMode } from "../api";
import type { SpeechLanguage } from "./speech";
import { RichText } from "./RichText";
import { cropsFor, type Look } from "./clips";
import { CenterSpinner } from "./LoadingSpinner";

// `shown`: el que es veu a la conversa quan el que s'envia al tutor porta instruccions afegides (botó «10», parts d'una explicació llarga).
export interface Turn { role: "user" | "assistant"; text: string; shown?: string; images?: string[]; look?: Look } // `images`: retalls (PNG en base64)

// Reconeixement de veu del navegador (Chrome, Edge, Safari); si no n'hi ha, el micròfon no es mostra.
/* eslint-disable @typescript-eslint/no-explicit-any */
const Recognition: any = typeof window === "undefined" ? null : (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;

interface TutorOptions {
  mode?: StudyMode;
  service?: string; // sense «concept», la conversa és lliure (qualsevol pregunta sobre AWS)
  concept?: string;
  level?: string;
  autoStart?: boolean; // demana d'entrada l'explicació en profunditat del concepte
  storageKey?: string; // si hi és, la conversa es conserva mentre duri la sessió del navegador
}

function load(key?: string): Turn[] {
  try {
    const raw = key ? sessionStorage.getItem(key) : null;
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

// Estat d'una conversa amb el tutor: les respostes es van afegint a `turns`.
export function useTutor({ mode = "aws", service = "", concept = "", level = "", autoStart = false, storageKey }: TutorOptions = {}) {
  const [turns, setTurns] = useState<Turn[]>(() => load(storageKey));
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState(""); // la resposta que s'està escrivint ara mateix
  const [error, setError] = useState("");
  const abort = useRef<AbortController>(undefined);
  const started = useRef(false);
  const round = useRef(0); // «Nova conversa» canvia de ronda: una resposta que arribi tard de l'anterior es descarta

  async function request(question: string, all: Turn[], images?: string[], look?: Look) {
    const mine = round.current;
    setBusy(true);
    setError("");
    // El servidor admet fins a 40 torns de 12000 caràcters: s'hi envien els darrers, retallats.
    const before = all.slice(-30).map((t) => ({ role: t.role, text: t.text.slice(0, 11900) }));
    // Una pregunta de continuació («i això?») torna a portar el retall: el model no recorda les imatges d'abans.
    const crops = cropsFor(all, images, look);
    const body = { concept, question, history: before, level };
    const tfm = { ...body, topic: service, ...(crops.images.length ? { images: crops.images, images_again: crops.again } : {}) };
    const gci = { ...body, topic: service };
    const aws = { ...body, service };
    const control = new AbortController();
    abort.current = control;
    try {
      let answer = await streamTutor(mode, mode === "tfm" ? tfm : mode === "aws" ? aws : gci, (soFar) => {
        if (round.current === mine) setPartial(soFar);
      }, control.signal);
      if (round.current !== mine) return;
      if (answer === null) {
        // No ha pogut arribar a trossos: es demana sencera.
        ({ answer } = mode === "tfm" ? await api.tfmTutor(tfm) : mode === "gci" ? await api.gciTutor(gci) : mode === "phrasal" ? await api.phrasalTutor(gci) : mode === "prepositions" ? await api.prepositionsTutor(gci) : await api.awsTutor(aws));
      }
      if (round.current !== mine) return;
      const text = answer;
      setTurns((t) => [...t, { role: "assistant", text }]);
    } catch (e) {
      if (round.current === mine) setError((e as Error).message);
    } finally {
      if (round.current === mine) { setBusy(false); setPartial(""); }
    }
  }

  function ask(question: string, shown?: string, images?: string[], look?: Look) {
    question = question.trim();
    if (!question || busy) return;
    setTurns((t) => [...t, { role: "user", text: question, ...(shown ? { shown } : {}), ...(images?.length ? { images } : {}), ...(look ? { look } : {}) }]);
    void request(question, turns, images, look);
  }

  useEffect(() => {
    if (!storageKey) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(turns));
    } catch {
      // Els retalls són imatges i l'espai és limitat: si no hi caben tots, es deixen els de les darreres preguntes.
      const light = (keep: number) => JSON.stringify(turns.map((t, i) => (t.images && i < turns.length - keep ? { ...t, images: undefined } : t)));
      try { sessionStorage.setItem(storageKey, light(6)); } catch { try { sessionStorage.setItem(storageKey, light(0)); } catch { /* idem */ } }
      /* sense emmagatzematge: la conversa només dura mentre la pàgina és oberta */
    }
  }, [turns, storageKey]);

  useEffect(() => {
    if (!autoStart || started.current) return;
    started.current = true;
    void request("", []);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // En obrir la pàgina i, si fa estona que no es toca, en tornar-hi: quan arriba la pregunta, el servidor ja és despert.
  useEffect(() => {
    const wake = () => warmTutor(mode);
    wake();
    window.addEventListener("pointerdown", wake);
    return () => window.removeEventListener("pointerdown", wake);
  }, [mode]);
  useEffect(() => () => abort.current?.abort(), []);

  function clear() {
    round.current += 1;
    abort.current?.abort();
    setPartial("");
    setTurns([]);
    setError("");
    setBusy(false);
    if (storageKey) try { sessionStorage.removeItem(storageKey); } catch { /* sense emmagatzematge */ }
  }

  return { turns, busy, partial, error, setError, ask, clear };
}

// Dictat en català (o en la llengua que es digui, per practicar-ne una altra): el que es diu s'afegeix al text. No s'atura en fer una pausa: continua escoltant fins que es
// toca el micròfon un altre cop (el navegador l'atura sol cada cert temps i aquí es torna a engegar).
// `supported` és fals als navegadors que no ho admeten.
// Si el micròfon no es pot compartir amb el reconeixement de veu (passa en alguns Android), l'equalitzador deixa de
// llegir el so real i es limita a animar-se.
// Al mòbil (Android, iPhone) l'equalitzador mai no obre el micròfon: si ho fa, el reconeixement de veu rep un so
// retallat o gairebé mut i no entén res. Allà les barres es mouen quan el reconeixedor diu que sent veu.
// A l'ordinador (sobretot Linux) passava el mateix: amb dos usos del micròfon alhora, el dictat no escrivia res.
// Ara l'equalitzador no obre mai el micròfon: les barres es mouen quan el reconeixedor diu que sent veu.
let meterBlocked = true;
const METER_OFF = "voice-meter-off";
const HEARING = "voice-hearing"; // detail: true quan sent veu, false quan calla

export function useDictation(onText: (said: string) => void, onError: (msg: string) => void, onInterim?: (heard: string) => void, language: SpeechLanguage = "ca-ES") {
  const [listening, setListening] = useState(false);
  const recognizer = useRef<any>(null);
  const wanted = useRef(false);
  const pendingText = useRef(""); // el que s'ha sentit però encara no és definitiu
  const callbacks = useRef({ onText, onError, onInterim });
  callbacks.current = { onText, onError, onInterim };

  function stop() {
    wanted.current = false;
    setListening(false);
    const left = pendingText.current;
    pendingText.current = "";
    callbacks.current.onInterim?.("");
    if (left) callbacks.current.onText(left);
    // `abort` i no `stop`: el que quedava a mig sentir ja s'ha afegit i així no arriba repetit.
    recognizer.current?.abort();
  }
  useEffect(() => () => { wanted.current = false; recognizer.current?.abort(); }, []);

  function begin() {
    const r = new Recognition();
    recognizer.current = r;
    r.lang = language;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    const hearing = (on: boolean) => window.dispatchEvent(new CustomEvent(HEARING, { detail: on }));
    r.onspeechstart = () => hearing(true);
    r.onspeechend = () => hearing(false);
    r.onresult = (ev: any) => {
      hearing(true);
      // Només el que ja és definitiu, i només el nou: així no es repeteix res (sobretot als mòbils).
      if (recognizer.current !== r) return;
      let heard = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) callbacks.current.onText(ev.results[i][0].transcript.trim());
        else heard += ev.results[i][0].transcript;
      }
      pendingText.current = heard.trim();
      // El que encara no és definitiu es mostra mentre parles (transcripció en directe).
      callbacks.current.onInterim?.(heard.trim());
    };
    r.onerror = (ev: any) => {
      if (ev?.error === "no-speech" || ev?.error === "aborted") return; // silenci: es torna a engegar a onend
      if (ev?.error === "audio-capture" && !meterBlocked) {
        // L'equalitzador tenia el micròfon: el deixa anar i el reconeixement es torna a engegar a onend.
        meterBlocked = true;
        window.dispatchEvent(new Event(METER_OFF));
        return;
      }
      wanted.current = false;
      setListening(false);
      callbacks.current.onError(
        ev?.error === "not-allowed" || ev?.error === "service-not-allowed"
          ? "El navegador no té permís per al micròfon."
          : ev?.error === "network"
            ? "Aquest navegador no pot transcriure la veu (passa amb Chromium a Linux). Prova-ho amb Google Chrome."
            : ev?.error === "audio-capture"
              ? "No arriba so del micròfon: mira que no el faci servir una altra aplicació."
              : "No s'ha pogut agafar la veu.",
      );
    };
    r.onend = () => {
      hearing(false);
      if (recognizer.current !== r) return;
      // Al mòbil el reconeixedor sovint s'atura abans de donar per definitiu el que has dit: no es perd, s'afegeix.
      const left = pendingText.current;
      pendingText.current = "";
      if (left) { callbacks.current.onInterim?.(""); callbacks.current.onText(left); }
      if (!wanted.current) return setListening(false);
      window.setTimeout(() => {
        if (!wanted.current) return;
        try { begin(); } catch { stop(); }
      }, 150);
    };
    r.start();
  }

  function toggle() {
    if (wanted.current) return stop();
    wanted.current = true;
    setListening(true);
    try { begin(); } catch { stop(); }
  }
  return { supported: !!Recognition, listening, toggle, stop };
}

/** Equalitzador mentre es grava: barres que es mouen amb el volum real del micròfon (o animades, si no es pot llegir). */
// `inline`: només les barres (moltes i primes), per posar dins del quadre de preguntar com fa Claude.
export function VoiceMeter({ inline = false }: { inline?: boolean } = {}) {
  const count = inline ? 22 : 9;
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [live, setLive] = useState(false);
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    let quiet = 0;
    const on = (e: Event) => {
      window.clearTimeout(quiet);
      if ((e as CustomEvent<boolean>).detail) { setHeard(true); quiet = window.setTimeout(() => setHeard(false), 1200); }
      else setHeard(false);
    };
    window.addEventListener(HEARING, on);
    return () => { window.removeEventListener(HEARING, on); window.clearTimeout(quiet); };
  }, []);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let frame = 0;
    let stopped = false;
    function release() {
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close().catch(() => undefined);
      stream = null;
      ctx = null;
      setLive(false);
    }
    const off = () => release();
    window.addEventListener(METER_OFF, off);
    if (!meterBlocked && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((s) => {
        if (stopped || meterBlocked) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        const AC = window.AudioContext ?? (window as any).webkitAudioContext;
        ctx = new AC();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = inline ? 128 : 64;
        ctx.createMediaStreamSource(s).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        setLive(true);
        const draw = () => {
          analyser.getByteFrequencyData(data);
          bars.current.forEach((bar, i) => {
            if (!bar) return;
            const v = (data[inline ? 1 + i * 2 : 2 + i * 3] ?? 0) / 255;
            bar.style.transform = `scaleY(${Math.max(0.12, Math.min(1, v * 1.4))})`;
          });
          frame = requestAnimationFrame(draw);
        };
        draw();
      }).catch(() => undefined);
    }
    return () => { stopped = true; window.removeEventListener(METER_OFF, off); release(); };
  }, []);
  const state = live ? " live" : heard ? " hearing" : "";
  if (inline) {
    return (
      <span className={`voice-meter inline${state}`} role="status" aria-label="T'escolto">
        <span className="voice-bars" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => <span key={i} ref={(el) => { bars.current[i] = el; }} style={{ animationDelay: `${(i % 7) * 0.09}s` }} />)}
        </span>
      </span>
    );
  }
  return (
    <div className={`voice-meter${state}`} role="status" aria-label="Gravant">
      <span className="voice-dot" aria-hidden="true" />
      <span className="voice-bars" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <span key={i} ref={(el) => { bars.current[i] = el; }} style={{ animationDelay: `${(i % 5) * 0.11}s` }} />)}
      </span>
      <span className="voice-label">T'escolto… toca el micròfon per acabar</span>
    </div>
  );
}

export function MicButton({ listening, onClick }: { listening: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`mic${listening ? " on" : ""}`} onClick={onClick} aria-label={listening ? "Atura el micròfon" : "Pregunta amb la veu"} aria-pressed={listening}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4" /></svg>
    </button>
  );
}

// La pregunta tal com es veu: si portava imatges, la miniatura (i el que hi has escrit) en lloc del text automàtic.
function Asked({ turn }: { turn: Turn }) {
  const pictures = turn.look ? [...(turn.images ?? []).map((i) => `data:image/png;base64,${i}`), ...turn.look.figures.map((f) => figureSrc(f))] : [];
  if (!turn.look || !pictures.length) return <p>{turn.shown ?? turn.text}</p>;
  return <>
    <div className="asked-pics">{pictures.map((src, i) => <img key={i} src={src} alt="Imatge adjunta a la pregunta" />)}</div>
    {turn.look.text && <p>{turn.look.text}</p>}
  </>;
}

export function Conversation({ turns, busy, partial = "", error, onSave, isSaved, onListen, speakingAt = null, extras }: {
  turns: Turn[]; busy: boolean; error: string;
  partial?: string; // la resposta que s'està escrivint: es veu en lloc del «Pensant…»
  onSave?: (index: number) => void; // desa al calaix la resposta `index` amb la seva pregunta (o el que hi hagi seleccionat a dins)
  isSaved?: (index: number) => boolean;
  extras?: (answer: string) => ReactNode; // el que va sota cada resposta (p. ex. les figures del TFM)
  onListen?: (index: number) => void; // botó «Escolta» a cada resposta
  speakingAt?: number | null; // resposta que s'està llegint en veu alta
}) {
  const box = useRef<HTMLDivElement>(null);
  // Una resposta nova es mostra des del començament (no pel final); mentre es pensa, es veu el «Pensant…». Si arriba a
  // trossos, es col·loca quan surt el primer i després no es mou res: ja l'estàs llegint.
  const writing = !!partial;
  const wrote = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const last = turns[turns.length - 1];
    if (wrote.current && !writing && !error && last?.role === "assistant") { wrote.current = false; return; }
    wrote.current = writing;
    if (!writing && (busy || error || last?.role !== "assistant")) {
      el.scrollTo({ top: el.scrollHeight });
      return;
    }
    const answer = el.querySelector<HTMLElement>("[data-last-answer]");
    // Si la pregunta portava una imatge, també s'ha de veure: queda just a sobre de la resposta.
    const asked = answer?.previousElementSibling;
    const top = asked?.querySelector(".asked-pics") ? (asked as HTMLElement) : answer;
    el.scrollTo({ top: top ? Math.max(0, top.offsetTop - 4) : 0 });
  }, [turns, busy, error, writing]);
  return (
    <div className="concept-chat" aria-live="polite" ref={box}>
      {turns.map((t, i) => (
        <div key={i} data-turn={i} className={t.role === "user" ? "me" : "bot-wrap"} data-last-answer={!writing && t.role === "assistant" && i === turns.length - 1 ? "" : undefined}>
          {t.role === "user" ? <Asked turn={t} /> : <div className="bot"><RichText text={t.text} />{extras?.(t.text)}</div>}
          {t.role === "assistant" && (onListen || (onSave && turns[i - 1]?.role === "user")) && (
            <span className="answer-tools">
              {onListen && (
                <button type="button" className={`link listen-answer${speakingAt === i ? " on" : ""}`} onClick={() => onListen(i)} aria-pressed={speakingAt === i}>
                  {speakingAt === i ? "■ Atura" : "▶ Escolta"}
                </button>
              )}
              {onSave && turns[i - 1]?.role === "user" && (
                <button type="button" className="link save-answer" onPointerDown={(e) => e.preventDefault()} onClick={() => onSave(i)}>
                  {isSaved?.(i) ? "Desada al calaix ✓" : "Desa al calaix de sastre"}
                </button>
              )}
            </span>
          )}
        </div>
      ))}
      {writing && <div className="bot-wrap" data-last-answer="" aria-busy="true"><div className="bot"><RichText text={partial} /></div></div>}
      {busy && !writing && <CenterSpinner label="Pensant…" />}
      {error && <p className="bot error">{error}</p>}
    </div>
  );
}

// Conversa amb el tutor dins d'una finestra o d'una pàgina: es pregunta escrivint o amb la veu.
export function TutorChat({ placeholder = "Pregunta el que vulguis…", starters = [], extras, ...options }: TutorOptions & { placeholder?: string; starters?: string[]; extras?: (answer: string) => ReactNode }) {
  const chat = useTutor(options);
  const [text, setText] = useState("");
  const voice = useDictation((said) => setText((t) => `${t} ${said}`.trim()), chat.setError);

  function send(e: FormEvent) {
    e.preventDefault();
    chat.ask(text);
    setText("");
  }

  return (
    <div className="chat">
      <Conversation turns={chat.turns} busy={chat.busy} partial={chat.partial} error={chat.error} extras={extras} />
      {!chat.turns.length && !chat.busy && starters.length > 0 && <div className="chat-starters">
        {starters.map((starter) => <button key={starter} type="button" onClick={() => chat.ask(starter)}>{starter}</button>)}
      </div>}
      <form className="concept-form" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label="La teva pregunta" maxLength={600} enterKeyHint="send" />
        {voice.supported && <MicButton listening={voice.listening} onClick={voice.toggle} />}
        <button type="submit" disabled={chat.busy || !text.trim()}>Envia</button>
      </form>
      {!voice.supported && <p className="muted small">Aquest navegador no pot dictar; escriu la pregunta.</p>}
    </div>
  );
}
