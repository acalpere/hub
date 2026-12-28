import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { Conversation, MicButton, VoiceMeter, useDictation, useTutor } from "../components/TutorChat";
import { canSpeak, speak, unlockSpeech } from "../components/speech";
import { AccentPicker } from "../phrasal/Listen";
import { heardVerb, talkVerbs } from "../phrasal/logic";
import { useAccent, usePhrasalVerbs } from "../phrasal/store";

const TOPICS: [string, string][] = [["Everyday life", "El dia a dia"], ["Work", "La feina"], ["Travel", "Viatges"], ["Plans and projects", "Plans i projectes"], ["Films, books and music", "Cine, llibres i música"], ["Surprise me", "Sorprèn-me"]];
const START = "Let's start. Ask me your first question.";
const FINISH = "Acabem la conversa. Corregeix-me, si us plau."; // el servidor en reconeix el començament
const PAUSE = 2600; // en una llengua que s'aprèn es fan pauses més llargues
const SETUP = "phrasal-talk-setup";

function stored(): { topic: string; keys: string[] } {
  try { return JSON.parse(sessionStorage.getItem(SETUP) || "null") ?? { topic: "", keys: [] }; } catch { return { topic: "", keys: [] }; }
}

export function PhrasalTalk() {
  const { verbs, error } = usePhrasalVerbs();
  const [accent, setAccent] = useAccent();
  const [setup, setSetup] = useState(stored);
  const [aloud, setAloud] = useState(canSpeak);
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [saved, setSaved] = useState<Set<number>>(new Set());
  const target = verbs ? (setup.keys.length ? verbs.filter((v) => setup.keys.includes(v.key)) : talkVerbs(verbs)) : [];
  const chat = useTutor({ mode: "phrasal", storageKey: "phrasal-talk", level: "conversa", service: setup.topic, concept: target.map((v) => v.verb).join(", ") });
  const started = chat.turns.length > 0;
  const finished = chat.turns.some((t) => t.role === "user" && t.text === FINISH);
  const mine = chat.turns.filter((t) => t.role === "user" && t.text !== START && t.text !== FINISH).map((t) => t.text);

  const silence = useRef<() => void>(() => undefined);
  const [speakingAt, setSpeakingAt] = useState<number | null>(null);
  function hush() { silence.current(); silence.current = () => undefined; setSpeakingAt(null); }
  function listen(i: number) {
    if (speakingAt === i) return hush();
    hush();
    setSpeakingAt(i);
    // La correcció és en català; la resta, en anglès.
    const correction = chat.turns[i - 1]?.text === FINISH;
    silence.current = speak(chat.turns[i]!.text, () => setSpeakingAt(null), correction ? "ca-ES" : accent);
  }
  useEffect(() => () => silence.current(), []);
  const answered = useRef(chat.turns.length);
  useEffect(() => {
    const last = chat.turns.length - 1;
    const isNew = chat.turns.length > answered.current;
    answered.current = chat.turns.length;
    if (isNew && aloud && chat.turns[last]?.role === "assistant" && chat.turns[last - 1]?.text !== FINISH) listen(last);
  }, [chat.turns]); // eslint-disable-line react-hooks/exhaustive-deps

  const pending = useRef("");
  const pause = useRef<number>(undefined);
  const voice = useDictation((said) => {
    if (!said) return;
    pending.current = `${pending.current} ${said}`.trim();
    setInterim("");
    setText(pending.current);
    window.clearTimeout(pause.current);
    pause.current = window.setTimeout(() => sendRef.current(pending.current), PAUSE);
  }, chat.setError, (heard) => { setInterim(heard); if (heard) window.clearTimeout(pause.current); }, accent);
  useEffect(() => () => window.clearTimeout(pause.current), []);

  function send(question: string, shown?: string) {
    if (!question.trim() || chat.busy) return;
    window.clearTimeout(pause.current);
    if (voice.listening) voice.stop();
    window.clearTimeout(pause.current); // en aturar-se, el dictat pot haver lliurat l'últim tros
    pending.current = "";
    hush();
    unlockSpeech();
    chat.ask(question, shown);
    setText("");
    setInterim("");
  }
  const sendRef = useRef(send);
  sendRef.current = send;

  function begin(topic: string) {
    const next = { topic, keys: target.map((v) => v.key) };
    setSetup(next);
    try { sessionStorage.setItem(SETUP, JSON.stringify(next)); } catch { /* sense emmagatzematge */ }
  }
  // La primera pregunta es demana quan el tema ja és a l'estat (el llegeix `useTutor`).
  const topicReady = setup.topic !== "" && !started && !!verbs;
  useEffect(() => { if (topicReady && !chat.busy && !chat.error) chat.ask(START, "Comencem"); }, [topicReady]); // eslint-disable-line react-hooks/exhaustive-deps

  function reset() {
    hush();
    window.clearTimeout(pause.current);
    if (voice.listening) voice.stop();
    window.clearTimeout(pause.current);
    pending.current = "";
    chat.clear();
    setText("");
    setInterim("");
    setSaved(new Set());
    setSetup({ topic: "", keys: [] });
    try { sessionStorage.removeItem(SETUP); } catch { /* sense emmagatzematge */ }
  }
  async function keep(i: number) {
    try {
      const correction = chat.turns[i - 1]?.text === FINISH;
      await api.saveEnglish("phrasal", correction ? `Correcció de la conversa: ${setup.topic}` : (chat.turns[i - 1]?.shown ?? chat.turns[i - 1]?.text ?? "Conversa"), chat.turns[i]!.text);
      setSaved((all) => new Set(all).add(i));
    } catch { chat.setError("No s'ha pogut desar al calaix. Torna-ho a provar."); }
  }
  const shown = interim ? `${text} ${interim}`.trim() : text;

  return <section className="aws gci phrasal">
    <h1>Conversa</h1>
    <p className="lead">Parla o escriu en anglès. Prova de fer sortir aquests verbs i, en acabar, et corregeixo en català.</p>
    <ErrorMessage message={error} />
    <ul className="pv-targets" aria-label="Verbs per fer sortir">{target.map((v) => {
      const used = mine.some((said) => heardVerb(v, said) === "ok");
      return <li key={v.key} className={used ? "used" : ""} title={v.meaning}><span lang="en">{v.verb}</span>{used && <span aria-label="ja l'has dit"> ✓</span>}</li>;
    })}</ul>
    <div className="pv-filters">
      <label className="pv-accent"><input type="checkbox" checked={aloud} disabled={!canSpeak} onChange={(event) => { setAloud(event.target.checked); if (!event.target.checked) hush(); }} /> Que em respongui en veu alta</label>
      <AccentPicker value={accent} onChange={setAccent} />
    </div>
    {!setup.topic && !started && <div className="pv-card">
      <p className="pv-ask">De què vols parlar?</p>
      <div className="pv-options">{TOPICS.map(([topic, name]) => <button key={topic} type="button" className="ghost" disabled={!verbs} onClick={() => { unlockSpeech(); begin(topic); }}>{name}</button>)}</div>
    </div>}
    {(setup.topic || started) && <div className="chat pv-chat">
      <Conversation turns={chat.turns} busy={chat.busy} partial={chat.partial} error={chat.error} onListen={canSpeak ? listen : undefined} speakingAt={speakingAt} onSave={(i) => void keep(i)} isSaved={(i) => saved.has(i)} />
      {!started && chat.error && <div className="pv-actions"><button type="button" onClick={() => chat.ask(START, "Comencem")}>Torna-ho a provar</button></div>}
      {started && !finished && <form className="concept-form" onSubmit={(event: FormEvent) => { event.preventDefault(); send(shown); }}>
        <input lang="en" value={shown} onChange={(event) => { setInterim(""); setText(event.target.value); pending.current = event.target.value; window.clearTimeout(pause.current); }} placeholder={voice.listening ? "I'm listening…" : "Say it in English"} aria-label="La teva resposta en anglès" maxLength={1500} enterKeyHint="send" />
        {voice.supported && <MicButton listening={voice.listening} onClick={() => { hush(); unlockSpeech(); window.clearTimeout(pause.current); pending.current = text; voice.toggle(); }} />}
        <button type="submit" disabled={chat.busy || !shown.trim()}>Envia</button>
      </form>}
      {voice.listening && <VoiceMeter inline />}
      <div className="pv-actions">
        {!finished && mine.length > 0 && <button type="button" className="ghost" disabled={chat.busy} onClick={() => send(FINISH, "Acaba i corregeix-me")}>Acaba i corregeix-me</button>}
        <button type="button" className="link" onClick={reset}>Conversa nova</button>
      </div>
    </div>}
  </section>;
}
