import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { GciTestRunner, type RunnerAttempt, type RunnerQuestion } from "../components/GciTestRunner";
import { useAssistContext } from "../gci/assistContext";
import { OFFICIAL_QUESTIONS, QUESTIONS_BY_TOPIC, explanationFor, studyFactFor, type StudyQuestion } from "../gci/examStudy";
import { QUESTION_REFS } from "../gci/normes";

type Attempts = Record<string, RunnerAttempt>;

const STORAGE_KEY = "gci-official-exam-progress-v1";
const POSITION_KEY = "gci-official-exam-position-v1";
const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function loadAttempts(): Attempts {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}

function toRunner(question: StudyQuestion): RunnerQuestion {
  return {
    id: question.id,
    label: question.reserve ? `Reserva ${question.number}` : `Pregunta ${question.number}`,
    question: question.question,
    options: question.options.map((option) => ({ id: option.id, text: option.text, explanation: explanationFor(question, option) })),
    correct: question.correct ?? undefined,
    topicLabel: question.topicLabel,
    topicSlug: question.topicSlug,
    keyFact: studyFactFor(question),
    refs: QUESTION_REFS[question.id] ?? [],
  };
}

function assistConcept(question: StudyQuestion, selected?: string) {
  const options = question.options.map((option) => `${option.id}) ${option.text}\n   → ${explanationFor(question, option)}`).join("\n");
  return `Pregunta oficial GSI 2026 (${question.reserve ? "reserva" : "núm."} ${question.number}): ${question.question}\n${options}\nResposta oficial: ${question.correct?.toUpperCase() ?? "ANUL·LADA"}${selected ? `. L'opositor ha marcat la ${selected.toUpperCase()}.` : ""}\nClau: ${studyFactFor(question)}`;
}

export function GciOfficialQuestions() {
  const [params, setParams] = useSearchParams();
  const [attempts, setAttempts] = useState<Attempts>(loadAttempts);
  const [query, setQuery] = useState("");
  const [onlyPending, setOnlyPending] = useState(false);
  const byTopic = params.get("ordre") === "tema";
  const topicFilter = params.get("tema") || "";
  const filterKey = `${byTopic}|${topicFilter}|${query}|${onlyPending}`;
  const [position, setPosition] = useState<{ key: string; index: number }>(() => {
    try { return JSON.parse(localStorage.getItem(POSITION_KEY) || "") as { key: string; index: number }; } catch { return { key: "", index: 0 }; }
  });
  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts)), [attempts]);
  useEffect(() => localStorage.setItem(POSITION_KEY, JSON.stringify(position)), [position]);

  const list = useMemo(() => {
    const q = norm(query.trim());
    const ordered = byTopic ? QUESTIONS_BY_TOPIC.flatMap((group) => group.questions) : OFFICIAL_QUESTIONS;
    return ordered.filter((question) => (!topicFilter || question.topicSlug === topicFilter)
      && (!q || norm(`${question.question} ${question.options.map((option) => option.text).join(" ")} ${question.topicLabel}`).includes(q))
      && (!onlyPending || !attempts[question.id]?.revealed));
  }, [byTopic, topicFilter, query, onlyPending]); // eslint-disable-line react-hooks/exhaustive-deps
  const questions = useMemo(() => list.map(toRunner), [list]);
  const index = position.key === filterKey ? Math.min(position.index, Math.max(questions.length - 1, 0)) : 0;
  const current = list[index];
  useAssistContext(current ? { service: current.topicLabel, concept: assistConcept(current, attempts[current.id]?.selected), label: `${current.reserve ? "Reserva" : "Pregunta"} ${current.number} del test oficial` } : null);

  function setParam(name: string, value: string) {
    const copy = new URLSearchParams(params);
    if (value) copy.set(name, value); else copy.delete(name);
    setParams(copy, { replace: true });
  }
  const done = OFFICIAL_QUESTIONS.filter((question) => attempts[question.id]?.revealed).length;

  return <section className="aws gci gci-official-questions">
    <header className="gci-runner-head">
      <p className="aws-cat">Test oficial GSI · 23 de maig de 2026</p>
      <h1>Les 105 preguntes</h1>
      <p className="muted small">{done} de 105 fetes. Tria una opció, comprova-la i mira el perquè de cada resposta.</p>
    </header>
    <details className="gci-runner-filters">
      <summary>Filtres{topicFilter || query || onlyPending || byTopic ? " (actius)" : ""}</summary>
      <div className="gci-runner-filter-grid">
        <div className="gci-view-switch" role="group" aria-label="Ordre de preguntes">
          <button type="button" aria-pressed={!byTopic} onClick={() => setParam("ordre", "")}>Ordre de l'examen</button>
          <button type="button" aria-pressed={byTopic} onClick={() => setParam("ordre", "tema")}>Per temes</button>
        </div>
        <select aria-label="Filtra per tema" value={topicFilter} onChange={(event) => setParam("tema", event.target.value)}>
          <option value="">Tots els temes</option>
          {QUESTIONS_BY_TOPIC.filter((group) => group.questions.length).map(({ topic, block, questions: items }) => <option key={topic.slug} value={topic.slug}>B{block.number}·T{topic.number} {topic.title} ({items.length})</option>)}
        </select>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cerca dins les preguntes…" aria-label="Cerca dins les preguntes" />
        <label className="gci-check"><input type="checkbox" checked={onlyPending} onChange={(event) => setOnlyPending(event.target.checked)} /> Només les que no he fet</label>
        {Object.keys(attempts).length > 0 && <button type="button" className="link gci-reset-all" onClick={() => { if (window.confirm("Vols esborrar totes les respostes i començar de nou?")) { setAttempts({}); setPosition({ key: filterKey, index: 0 }); } }}>Reinicia el progrés</button>}
      </div>
    </details>
    <GciTestRunner
      questions={questions}
      attempts={attempts}
      onAttempt={(id, attempt) => setAttempts((all) => { const next = { ...all }; if (attempt.selected) next[id] = attempt; else delete next[id]; return next; })}
      index={index}
      onIndex={(next) => setPosition({ key: filterKey, index: next })}
    />
  </section>;
}
