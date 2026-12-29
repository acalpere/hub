import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import type { PhrasalExample, PrepositionRule, PrepositionQuestion } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { GuideText, marks } from "../components/GuideText";
import { CenterSpinner } from "../components/LoadingSpinner";
import { useAssistContext } from "../gci/assistContext";
import { useGlossary } from "../glossary/store";
import { useStudyDocuments } from "../study/documents";
import { English } from "../phrasal/Listen";
import { shuffled, usePrepositions } from "../phrasal/prepositions";
import { HomeTile } from "./PhrasalPage";

const BASE = "/angles/preposicions";

/** El primer filtre quan es dubta: quan va cada una i quan ja es pot descartar. */
function Rules({ rules }: { rules: PrepositionRule[] }) {
  return <section className="prep-rules" aria-labelledby="regles">
    <h2 id="regles">Regles generals</h2>
    <div>{rules.map((rule) => <article key={rule.word}>
      <h3 lang="en">{rule.word}</h3>
      <dl>
        <dt>Lloc</dt><dd>{marks(rule.place)}</dd>
        <dt>Temps</dt><dd>{marks(rule.time)}</dd>
        <dt className="no">Aquí no va si…</dt><dd>{rule.avoid}</dd>
      </dl>
    </article>)}</div>
    <p className="muted">Les excepcions i els detalls són més avall, a «Per estudiar».</p>
  </section>;
}

export function PrepositionsHome() {
  const { guide, error } = usePrepositions();
  const glossary = useGlossary("prepositions");
  const documents = useStudyDocuments("prepositions");
  return <section className="aws gci phrasal aws-home">
    <div className="gci-hero">
      <h1>Preposicions</h1>
      <p>Quan va at, quan in, quan on i quan no hi va res.</p>
    </div>
    <ErrorMessage message={error} />
    {guide && <Rules rules={guide.rules} />}
    <nav className="aws-tiles" aria-label="Seccions de preposicions">
      <HomeTile to={`${BASE}/prova`} icon="practice" title="Posa't a prova" text="Tria at, in, on o res, i mira per què" count={guide?.questions.length} />
      <HomeTile to={`${BASE}/tradueix`} icon="talk" title="Digues-ho en anglès" text="Frases curioses: hang up on me, pick me up…" count={guide?.translations.length} />
      <HomeTile to={`${BASE}/documents`} icon="documents" title="Els meus documents" text="Mira els que hi ha, afegeix-ne o treu-ne" count={documents?.length} />
      <HomeTile to={`${BASE}/calaix`} icon="drawer" title="Calaix de sastre" text="Les respostes que has desat" />
      <HomeTile to={`${BASE}/glossari`} icon="glossary" title="Glossari" text="On time, in time, at last… en una frase" count={glossary?.length} />
    </nav>
    {!guide && !error && <CenterSpinner />}
    {guide && <>
      <h2>Per estudiar</h2>
      <ol className="prep-list">{guide.sections.map((s) => <li key={s.number}><Link to={`${BASE}/${s.number}`}><span>{s.number}</span>{s.title}</Link></li>)}</ol>
      <p><a className="link" href="/at-in-on.pdf" target="_blank" rel="noreferrer">Obre el PDF sencer</a></p>
    </>}
  </section>;
}

export function PrepositionsSection() {
  const { number } = useParams();
  const { guide, error } = usePrepositions();
  const at = guide?.sections.findIndex((s) => String(s.number) === number) ?? -1;
  const section = guide?.sections[at], before = guide?.sections[at - 1], after = guide?.sections[at + 1];
  useAssistContext(section ? { service: "Preposicions", concept: `${section.number}. ${section.title}\n${section.text.replace(/\*\*|[[\]]/g, "")}`, label: section.title } : null);
  return <section className="aws gci phrasal">
    <ErrorMessage message={error} />
    {!guide && !error && <CenterSpinner />}
    {guide && !section && <p>Aquest apartat no hi és. <Link to={BASE}>Torna a Preposicions</Link></p>}
    {section && <>
      <h1>{section.title}</h1>
      <GuideText text={section.text} />
      <nav className="prep-next" aria-label="Altres apartats">
        {before && <Link to={`${BASE}/${before.number}`}>← {before.title}</Link>}
        {after && <Link to={`${BASE}/${after.number}`}>{after.title} →</Link>}
      </nav>
    </>}
  </section>;
}

const CHOICES = ["at", "in", "on", "res"] as const;
const sentence = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
const fill = (question: PrepositionQuestion) => question.answer === "res" ? question.text.replace("___ ", "") : question.text.replace("___", question.answer);

/** Una volta a tots els exercicis, barrejats; en acabar es poden repetir només els fallats. */
function useRound<T>(items: T[]) {
  const [round, setRound] = useState(() => shuffled(items));
  const [n, setN] = useState(0);
  const [missed, setMissed] = useState<T[]>([]);
  return {
    item: round[n], n, total: round.length, missed,
    miss: (item: T) => setMissed((all) => [...all, item]),
    next: () => setN(n + 1),
    start: (chosen: T[]) => { setRound(shuffled(chosen)); setN(0); setMissed([]); },
  };
}

function Position({ round }: { round: { n: number; total: number; missed: unknown[] } }) {
  return <p className="muted">{round.n + 1} de {round.total}{round.missed.length > 0 && ` · ${round.missed.length} per repassar`}</p>;
}

function Result<T>({ round, all, row }: { round: ReturnType<typeof useRound<T>>; all: T[]; row: (item: T) => ReactNode }) {
  const { missed, total, start } = round;
  return <div className="pv-card">
    <p className="pv-ask">{total - missed.length} de {total} bé</p>
    {missed.length > 0 && <><p>Per repassar:</p><ul className="pv-list">{missed.map((item, i) => <li key={i} className="pv-example">{row(item)}</li>)}</ul></>}
    <div className="pv-actions">
      {missed.length > 0 && <button type="button" onClick={() => start(missed)}>Repeteix les que has fallat</button>}
      <button type="button" className={missed.length ? "ghost" : undefined} onClick={() => start(all)}>Torna a començar</button>
    </div>
  </div>;
}

function Test({ questions }: { questions: PrepositionQuestion[] }) {
  const round = useRound(questions);
  const [given, setGiven] = useState("");
  const question = round.item;
  const concept = !question ? "" : given
    ? `Pregunta del test: ${question.text}\nJo he respost: ${given}\nLa bona: ${question.answer} (${question.why})`
    : `Pregunta del test que encara no he respost (no me'n diguis la solució si no te la demano): ${question.text}`;
  useAssistContext(question ? { service: "Preposicions", concept, label: "Pregunta del test" } : null);
  if (!question) return <Result round={round} all={questions} row={(m) => <><span lang="en">{fill(m)}</span><span>{sentence(m.why)} <Link to={`${BASE}/${m.section}`}>Apartat {m.section}</Link></span></>} />;
  function answer(choice: string) {
    setGiven(choice);
    if (choice !== question!.answer) round.miss(question!);
  }
  const right = given === question.answer;
  const [head, tail] = question.text.split("___");
  return <>
    <Position round={round} />
    <div className="pv-card" key={question.text}>
      <p className="pv-ask" lang="en">{given && question.answer === "res" ? fill(question) : given ? <>{head}<mark className="pv-mark">{question.answer}</mark>{tail}</> : <>{head}<span className="pv-gap" aria-label="buit">____</span>{tail}</>}</p>
      <div className="pv-options prep-options">{CHOICES.map((c) => <button key={c} type="button" className={`ghost ${given && c === question.answer ? "right" : given === c ? "wrong" : ""}`.trim()} disabled={!!given} onClick={() => answer(c)}>{c}</button>)}</div>
      {given && <div className="pv-result" role="status">
        <p className={right ? "pv-right" : "pv-wrong"}>{right ? "Bé!" : question.answer === "res" ? "Aquí no hi va res" : `Hi va «${question.answer}»`}</p>
        <p>{sentence(question.why)} <Link to={`${BASE}/${question.section}`}>Apartat {question.section}</Link></p>
        <div className="pv-actions"><button type="button" autoFocus onClick={() => { round.next(); setGiven(""); }}>{round.n + 1 < round.total ? "Següent" : "Resultat"}</button></div>
      </div>}
    </div>
  </>;
}

export function PrepositionsTest() {
  const { guide, error } = usePrepositions();
  return <section className="aws gci phrasal">
    <h1>Posa't a prova</h1>
    <p className="lead">Què hi va al buit? «Res» vol dir que no cal cap preposició.</p>
    <ErrorMessage message={error} />
    {!guide && !error && <CenterSpinner />}
    {guide && <Test questions={guide.questions} />}
  </section>;
}

function Translate({ phrases }: { phrases: PhrasalExample[] }) {
  const round = useRound(phrases);
  const [turned, setTurned] = useState(false);
  const phrase = round.item;
  const concept = !phrase ? "" : turned
    ? `Frase per traduir: ${phrase.ca}\nLa solució: ${phrase.en.replace(/[[\]]/g, "")}`
    : `Frase per traduir que encara no he resolt (no me'n diguis la solució si no te la demano): ${phrase.ca}`;
  useAssistContext(phrase ? { service: "Preposicions", concept, label: "Digues-ho en anglès" } : null);
  if (!phrase) return <Result round={round} all={phrases} row={(m) => <><English en={m.en} /><span>{m.ca}</span></>} />;
  function next(knew: boolean) {
    if (!knew) round.miss(phrase!);
    round.next();
    setTurned(false);
  }
  return <>
    <Position round={round} />
    <div className="pv-card" key={phrase.ca}>
      <p className="pv-ask">{phrase.ca}</p>
      {!turned ? <div className="pv-actions"><button type="button" onClick={() => setTurned(true)}>Mostra la solució</button></div> : <div className="pv-result" role="status">
        <p className="pv-ask"><English en={phrase.en} /></p>
        <div className="pv-actions">
          <button type="button" className="ghost" onClick={() => next(false)}>No ho sabia</button>
          <button type="button" onClick={() => next(true)}>Ho sabia</button>
        </div>
      </div>}
    </div>
  </>;
}

export function PrepositionsTranslate() {
  const { guide, error } = usePrepositions();
  return <section className="aws gci phrasal">
    <h1>Digues-ho en anglès</h1>
    <p className="lead">Digues la frase en veu alta i després mira la solució. Tot surt dels apartats 7, 9 i 10.</p>
    <ErrorMessage message={error} />
    {!guide && !error && <CenterSpinner />}
    {guide && <Translate phrases={guide.translations} />}
  </section>;
}
