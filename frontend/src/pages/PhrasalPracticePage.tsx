import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { api, type PhrasalExample, type PhrasalVerb } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { CenterSpinner } from "../components/LoadingSpinner";
import { MicButton, VoiceMeter, useDictation } from "../components/TutorChat";
import { canSpeak } from "../components/speech";
import { useAssistContext } from "../gci/assistContext";
import { AccentPicker, English, Example, Listen, useEnglish } from "../phrasal/Listen";
import { NEW_PER_DAY, TYPE_NOTES, checkGap, heardVerb, optionsFor, plainExample, sessionFor, today } from "../phrasal/logic";
import { reviewVerb, useAccent, usePhrasalVerbs, type Accent } from "../phrasal/store";

type Mode = "targeta" | "buit" | "veu" | "escolta";
const MODES: [Mode, string][] = [["targeta", "Targeta"], ["buit", "Omple el buit"], ["veu", "Digues-ho"], ["escolta", "Escolta"]];
const PAUSE = 1800; // silenci que dona la frase per acabada

interface ExerciseProps {
  verb: PhrasalVerb; example: PhrasalExample; accent: Accent; verbs: PhrasalVerb[];
  done: boolean; onDone: (right: boolean) => void;
}

function Typed({ label, onSubmit, onSkip }: { label: string; onSubmit: (text: string) => void; onSkip: () => void }) {
  const [text, setText] = useState("");
  return <form className="pv-answer" onSubmit={(event: FormEvent) => { event.preventDefault(); if (text.trim()) onSubmit(text); }}>
    <input value={text} onChange={(event) => setText(event.target.value)} placeholder={label} aria-label={label} autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={200} />
    <button type="submit" disabled={!text.trim()}>Comprova</button>
    <button type="button" className="ghost" onClick={onSkip}>No ho sé</button>
  </form>;
}

function Flashcard({ example, done, onDone }: ExerciseProps) {
  const [turned, setTurned] = useState(false);
  return <>
    <p className="pv-ask">{example.ca}</p>
    {!turned && !done && <><p className="muted">Pensa com ho diries en anglès amb un phrasal verb.</p><div className="pv-actions"><button type="button" onClick={() => setTurned(true)}>Gira la targeta</button></div></>}
    {turned && !done && <><p className="pv-ask"><English en={example.en} /></p><div className="pv-actions">
      <button type="button" className="ghost" onClick={() => onDone(false)}>No el sabia</button>
      <button type="button" onClick={() => onDone(true)}>El sabia</button>
    </div></>}
  </>;
}

function Gap({ verb, example, done, onDone }: ExerciseProps) {
  const [note, setNote] = useState("");
  function check(text: string) {
    const result = checkGap(verb, example, text);
    if (result === "form") setNote("El verb és aquest, però aquí va en una altra forma. Torna-ho a provar.");
    else onDone(result === "ok");
  }
  return <>
    <p className="pv-ask"><English en={example.en} gap={!done} /></p>
    {!done && <><p className="muted">{example.ca}</p><Typed label="Les paraules que falten" onSubmit={check} onSkip={() => onDone(false)} />{note && <p role="status">{note}</p>}</>}
  </>;
}

function Say({ verb, example, accent, done, onDone }: ExerciseProps) {
  const [heard, setHeard] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const said = useRef("");
  const pause = useRef<number>(undefined);
  function check(text: string, sure = true) {
    const result = heardVerb(verb, text);
    if (result === "ok") { window.clearTimeout(pause.current); voice.stop(); onDone(true); return; }
    if (!sure) return;
    voice.stop();
    said.current = "";
    setNote(result === "order"
      ? verb.type === "S" ? "El verb és aquest, però el pronom ha d'anar al mig. Torna-ho a dir." : "El verb és aquest, però no es pot separar. Torna-ho a dir."
      : "No hi he sentit el phrasal verb. Torna-ho a provar o prem «No ho sé».");
  }
  const finished = useRef(done);
  finished.current = done;
  const voice = useDictation((text) => {
    if (finished.current || !text) return;
    said.current = `${said.current} ${text}`.trim();
    setHeard(said.current);
    window.clearTimeout(pause.current);
    const all = said.current;
    pause.current = window.setTimeout(() => check(all), PAUSE);
    check(all, false);
  }, setError, (text) => {
    if (!text) return;
    window.clearTimeout(pause.current); // encara parles
    setHeard(`${said.current} ${text}`.trim());
  }, accent);
  useEffect(() => () => window.clearTimeout(pause.current), []);
  function toggle() {
    window.clearTimeout(pause.current);
    if (!voice.listening) { said.current = ""; setHeard(""); setNote(""); setError(""); }
    voice.toggle();
  }
  return <>
    <p className="pv-ask">{example.ca}</p>
    {!done && <>
      <p className="muted">Digues-ho en anglès. Pots fer servir altres paraules, però hi ha de sortir el phrasal verb.</p>
      {voice.supported && <div className="pv-mic"><MicButton listening={voice.listening} onClick={toggle} /><span>{voice.listening ? <VoiceMeter inline /> : "Toca el micròfon i parla en anglès"}</span></div>}
      {!voice.supported && <p className="muted small">Aquest navegador no reconeix la veu: escriu la frase, o prova-ho amb Google Chrome.</p>}
    </>}
    {heard && <p>He entès: <span lang="en">«{heard}»</span></p>}
    {!done && <>
      {note && <p role="status">{note}</p>}
      <ErrorMessage message={error} />
      <Typed label="O escriu la frase" onSubmit={(text) => { setHeard(text); check(text); }} onSkip={() => { window.clearTimeout(pause.current); voice.stop(); onDone(false); }} />
    </>}
  </>;
}

function Hear({ verb, example, accent, verbs, done, onDone }: ExerciseProps) {
  const options = useMemo(() => optionsFor(verb, verbs), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState("");
  const [text, setText] = useState(!canSpeak);
  const english = useEnglish(accent);
  return <>
    <p className="pv-ask">Escolta la frase. Què hi vol dir el phrasal verb?</p>
    {!done && <div className="pv-actions">
      <button type="button" onClick={() => english.say(plainExample(example.en))}>{english.speaking ? "Sonant…" : "▶ Escolta la frase"}</button>
      {!text && <button type="button" className="link" onClick={() => setText(true)}>Mostra el text</button>}
    </div>}
    {text && !done && <p><English en={example.en} /></p>}
    <div className="pv-options">{options.map((option) => <button key={option.key} type="button" disabled={done}
      className={`ghost${done && option.key === verb.key ? " right" : done && option.key === picked ? " wrong" : ""}`}
      onClick={() => { english.stop(); setPicked(option.key); onDone(option.key === verb.key); }}>{option.meaning}</button>)}</div>
  </>;
}

const EXERCISES = { targeta: Flashcard, buit: Gap, veu: Say, escolta: Hear };

export function PhrasalPractice() {
  const { verbs, fresh, error } = usePhrasalVerbs();
  const [accent, setAccent] = useAccent();
  const [mode, setMode] = useState<Mode>("targeta");
  const [queue, setQueue] = useState<PhrasalVerb[] | null>(null);
  const [at, setAt] = useState(0);
  const [right, setRight] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [failed, setFailed] = useState("");
  // Frases noves per als verbs que ja s'han practicat: es demanen en començar i es fan servir si arriben a temps.
  const [sentences, setSentences] = useState<Record<string, PhrasalExample>>({});
  function start(next: PhrasalVerb[]) {
    setQueue(next);
    setAt(0);
    setRight(null);
    setScore(0);
    const seen = next.filter((v) => (v.card?.seen ?? 0) > 0).slice(0, 12).map((v) => v.key);
    if (seen.length) api.freshPhrasalExamples(seen).then((r) => setSentences((all) => ({ ...all, ...r.examples }))).catch(() => undefined);
  }
  useEffect(() => { if (fresh && verbs && !queue) start(sessionFor(verbs, today())); }, [fresh, verbs, queue]); // eslint-disable-line react-hooks/exhaustive-deps

  const verb = queue?.[at];
  // La frase es tria en arribar al verb i ja no canvia, encara que després n'arribi una de nova.
  const chosen = useRef<{ at: number; queue: PhrasalVerb[]; example: PhrasalExample } | null>(null);
  if (verb && queue && (chosen.current?.at !== at || chosen.current.queue !== queue)) {
    chosen.current = { at, queue, example: sentences[verb.key] ?? verb.examples[(verb.card?.seen ?? 0) % verb.examples.length]! };
  }
  const example = chosen.current?.example;
  // L'assistent només sap quin verb és quan ja has respost: abans seria dir-te la solució.
  useAssistContext(verb && right !== null ? { service: verb.verb, concept: `${verb.verb}: ${verb.meaning}. ${plainExample(example?.en ?? "")}`, label: verb.verb } : null);

  function finish(ok: boolean) {
    if (!verb || right !== null) return;
    setRight(ok);
    if (ok) setScore((n) => n + 1);
    setFailed("");
    reviewVerb(verb.key, ok).catch(() => setFailed("Aquesta resposta no s'ha pogut desar. Mira la connexió."));
  }
  const Exercise = EXERCISES[mode];
  const more = verbs ? sessionFor(verbs, today(), NEW_PER_DAY) : [];
  return <section className="aws gci phrasal">
    <h1>Practicar</h1>
    <div className="pv-filters">
      <div role="group" aria-label="Manera de practicar">{MODES.map(([key, name]) => <button key={key} type="button" className="ghost" aria-pressed={mode === key} disabled={right !== null} onClick={() => setMode(key)}>{name}</button>)}</div>
      <AccentPicker value={accent} onChange={setAccent} />
    </div>
    <ErrorMessage message={error || failed} />
    {!queue && !error && <CenterSpinner />}
    {queue && verb && example && <div className="pv-card">
      <p className="muted small">{at + 1} de {queue.length}{verb.card?.seen ? "" : " · nou"}</p>
      <Exercise key={`${at}-${mode}`} verb={verb} example={example} accent={accent} verbs={verbs ?? []} done={right !== null} onDone={finish} />
      {right !== null && <div className="pv-result">
        <p role="status" className={right ? "pv-right" : "pv-wrong"}>{right ? "Correcte." : "Era aquest:"}</p>
        <Example example={example} />
        <p><strong lang="en">{verb.verb}</strong>: {verb.meaning}.</p>
        <p className="muted small">{TYPE_NOTES[verb.type]}</p>
        <div className="pv-actions">
          <Listen key={at} accent={accent} text={plainExample(example.en)} />
          <button type="button" autoFocus onClick={() => { setAt((n) => n + 1); setRight(null); }}>{at + 1 < queue.length ? "Següent" : "Acaba"}</button>
        </div>
      </div>}
    </div>}
    {queue && !verb && <div className="pv-card">
      <p className="pv-ask">{queue.length ? `Fet: ${score} de ${queue.length}.` : "Avui ja no et toca res més."}</p>
      <p>{queue.length ? "Els que has encertat tornaran d'aquí a uns dies; els altres, demà." : "Demà en tindràs cinc de nous i els que toqui repassar."}</p>
      <div className="pv-actions">
        {more.length > 0 && <button type="button" onClick={() => start(more)}>{more.length === 1 ? "Un més" : `${more.length} més`}</button>}
        <Link className="btn ghost" to="/phrasal/conversa">Conversa en anglès</Link>
        <Link className="btn ghost" to="/phrasal/llista">Mira la llista</Link>
      </div>
    </div>}
  </section>;
}
