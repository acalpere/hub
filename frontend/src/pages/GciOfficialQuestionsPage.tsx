import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { TutorChat } from "../components/TutorChat";
import { OFFICIAL_QUESTIONS, QUESTIONS_BY_TOPIC, explanationFor, studyGuideFor, type ExamOptionId, type StudyQuestion } from "../gci/examStudy";

type Attempt = { selected?: ExamOptionId; revealed?: boolean };
type Attempts = Record<string, Attempt>;
type ViewMode = "exam" | "topic";

const STORAGE_KEY = "gci-official-exam-progress-v1";
const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function loadAttempts(): Attempts {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}

function QuestionCard({ question, attempt, onChange, onReset }: {
  question: StudyQuestion;
  attempt: Attempt;
  onChange: (attempt: Attempt) => void;
  onReset: () => void;
}) {
  const guide = studyGuideFor(question);
  const revealed = Boolean(attempt.revealed);
  const isCorrect = Boolean(question.correct && attempt.selected === question.correct);
  const label = question.reserve ? `Reserva ${question.number}` : `Pregunta ${question.number}`;
  return <article className={`gci-question-card${revealed ? " is-revealed" : ""}`} id={question.id}>
    <header className="gci-question-head">
      <span className="gci-question-number">{label}</span>
      <Link to={`/gci/temari/${question.topicSlug}`} className="gci-question-topic">{question.topicLabel}</Link>
    </header>
    <h3>{question.question}</h3>
    <fieldset disabled={revealed} className="gci-options">
      <legend className="sr-only">Opcions de {label}</legend>
      {question.options.map((option) => {
        const selected = attempt.selected === option.id;
        const correct = revealed && question.correct === option.id;
        const wrong = revealed && selected && question.correct !== option.id && Boolean(question.correct);
        return <label key={option.id} className={`gci-option${selected ? " selected" : ""}${correct ? " correct" : ""}${wrong ? " wrong" : ""}`}>
          <span className="gci-option-line">
            <input type="radio" name={question.id} value={option.id} checked={selected} onChange={() => onChange({ selected: option.id })} />
            <strong>{option.id.toUpperCase()}</strong><span>{option.text}</span>
          </span>
          {revealed && <span className="gci-option-explanation"><b>{correct ? "Correcta." : question.correct ? "Incorrecta." : "Pregunta anul·lada."}</b> {explanationFor(question, option)}</span>}
        </label>;
      })}
    </fieldset>
    {!revealed ? <button type="button" className="quiz-cta gci-reveal" disabled={!attempt.selected} onClick={() => onChange({ ...attempt, revealed: true })}>Veure la solució</button> : <>
      <div className={`gci-result ${!question.correct ? "annulled" : isCorrect ? "right" : "bad"}`} role="status">
        {!question.correct ? "Aquesta pregunta va ser anul·lada i no puntua." : isCorrect ? "Resposta correcta." : `Resposta incorrecta. La correcta és la ${question.correct.toUpperCase()}.`}
      </div>
      <section className="gci-study-note">
        <h4>Per estudiar-ho bé</h4>
        <p>{guide.summary}</p>
        <ul>{guide.points.map((point) => <li key={point}>{point}</li>)}</ul>
        <div className="gci-study-actions">
          <Link to={`/gci/temari/${question.topicSlug}`}>Obre el tema complet</Link>
          {guide.sources.slice(0, 2).map((source) => <a key={source.id} href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>)}
          <button type="button" className="link" onClick={onReset}>Torna-ho a provar</button>
        </div>
        <details className="gci-deep-dive"><summary>Aprofundeix amb el tutor</summary>
          <TutorChat mode="gci" service={question.topicLabel} concept={`${question.question}\n${question.options.map((option) => `${option.id}) ${option.text}`).join("\n")}\nResposta oficial: ${question.correct?.toUpperCase() ?? "ANUL·LADA"}`} autoStart={false} placeholder="Pregunta per què una opció és correcta o incorrecta…" />
        </details>
      </section>
    </>}
  </article>;
}

export function GciOfficialQuestions() {
  const [params, setParams] = useSearchParams();
  const [attempts, setAttempts] = useState<Attempts>(loadAttempts);
  const [query, setQuery] = useState("");
  const view = (params.get("ordre") === "tema" ? "topic" : "exam") as ViewMode;
  const topicFilter = params.get("tema") || "";
  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts)), [attempts]);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return OFFICIAL_QUESTIONS.filter((question) => (!topicFilter || question.topicSlug === topicFilter) && (!q || norm(`${question.question} ${question.options.map((option) => option.text).join(" ")} ${question.topicLabel}`).includes(q)));
  }, [query, topicFilter]);
  const revealed = OFFICIAL_QUESTIONS.filter((question) => attempts[question.id]?.revealed && question.correct).length;
  const correct = OFFICIAL_QUESTIONS.filter((question) => attempts[question.id]?.revealed && attempts[question.id]?.selected === question.correct && question.correct).length;

  function update(question: StudyQuestion, attempt: Attempt) { setAttempts((current) => ({ ...current, [question.id]: attempt })); }
  function reset(question: StudyQuestion) { setAttempts((current) => { const next = { ...current }; delete next[question.id]; return next; }); }
  function setView(next: ViewMode) {
    const copy = new URLSearchParams(params);
    if (next === "topic") copy.set("ordre", "tema"); else copy.delete("ordre");
    setParams(copy);
  }

  return <section className="aws gci gci-official-questions">
    <header className="gci-test-hero">
      <div><p className="aws-cat">Qüestionari oficial · 23 de maig de 2026</p><h1>Practica les 105 preguntes</h1>
        <p className="lead">Marca una opció, comprova-la i estudia tant la resposta bona com els distractors. Les preguntes anul·lades es mostren, però no puntuen.</p></div>
      <div className="gci-score" aria-label="Progrés"><strong>{correct}/{revealed || 0}</strong><span>encerts corregits</span><small>{Object.values(attempts).filter((item) => item.revealed).length} de 105 revisades</small></div>
    </header>
    <div className="gci-test-tools">
      <div className="gci-view-switch" role="group" aria-label="Ordre de preguntes">
        <button type="button" aria-pressed={view === "exam"} onClick={() => setView("exam")}>Ordre de l'examen</button>
        <button type="button" aria-pressed={view === "topic"} onClick={() => setView("topic")}>Ordre temàtic</button>
      </div>
      <select aria-label="Filtra per tema" value={topicFilter} onChange={(event) => { const copy = new URLSearchParams(params); if (event.target.value) copy.set("tema", event.target.value); else copy.delete("tema"); setParams(copy); }}>
        <option value="">Tots els temes</option>
        {QUESTIONS_BY_TOPIC.map(({ topic, block, questions }) => <option key={topic.slug} value={topic.slug}>Tema {block.number}.{topic.number} · {topic.title} ({questions.length})</option>)}
      </select>
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cerca dins les preguntes…" aria-label="Cerca dins les preguntes" />
      {Object.keys(attempts).length > 0 && <button type="button" className="link gci-reset-all" onClick={() => { if (window.confirm("Vols esborrar totes les respostes i començar de nou?")) setAttempts({}); }}>Reinicia el progrés</button>}
    </div>
    {view === "exam" ? <div className="gci-question-list">
      {filtered.map((question) => <QuestionCard key={question.id} question={question} attempt={attempts[question.id] || {}} onChange={(attempt) => update(question, attempt)} onReset={() => reset(question)} />)}
    </div> : <div className="gci-question-groups">
      {QUESTIONS_BY_TOPIC.map(({ topic, block, questions }) => {
        const visible = questions.filter((question) => filtered.some((item) => item.id === question.id));
        if (!visible.length) return null;
        return <section key={topic.slug} className="gci-question-group"><h2>Bloc {block.number} · Tema {topic.number} · {topic.title}</h2><p>{topic.summary}</p>
          {visible.map((question) => <QuestionCard key={question.id} question={question} attempt={attempts[question.id] || {}} onChange={(attempt) => update(question, attempt)} onReset={() => reset(question)} />)}
        </section>;
      })}
    </div>}
    {!filtered.length && <p className="muted">No hi ha preguntes que coincideixin amb aquests filtres.</p>}
  </section>;
}
