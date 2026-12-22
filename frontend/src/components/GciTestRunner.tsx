import { PopupHighlighter } from "../highlights";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import type { LawRef } from "../gci/normes";
import { LawRefButtons } from "./GciLawViewer";

export interface RunnerOption { id: string; text: string; explanation: string }
export interface RunnerQuestion {
  id: string;
  label: string;
  question: string;
  options: RunnerOption[];
  correct?: string; // sense resposta: pregunta anul·lada
  topicLabel?: string;
  topicSlug?: string;
  keyFact?: string;
  refs?: LawRef[];
}
export interface RunnerAttempt { selected?: string; revealed?: boolean }

const LETTERS = "ABCDEFGH";

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = before; };
  }, [onClose]);
  return createPortal(<PopupHighlighter><div className="dlg-backdrop gci-sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <div className="gci-sheet" role="dialog" aria-modal="true" aria-label={title}>
      <header><strong>{title}</strong><button type="button" className="gci-sheet-x" aria-label="Tanca" onClick={onClose}>×</button></header>
      <div className="gci-sheet-body">{children}</div>
      <footer><button type="button" className="gci-btn primary" onClick={onClose}>Entesos</button></footer>
    </div>
  </div></PopupHighlighter>, document.body);
}

/**
 * Test pregunta a pregunta, pensat per al mòbil: una targeta, comprovar, explicació de totes
 * les opcions en una finestra que es tanca, i anterior / següent sense haver de fer scroll.
 */
export function GciTestRunner({ questions, attempts, onAttempt, index, onIndex, total, waiting, footer }: {
  questions: RunnerQuestion[];
  attempts: Record<string, RunnerAttempt>;
  onAttempt: (id: string, attempt: RunnerAttempt) => void;
  index: number;
  onIndex: (index: number) => void;
  total?: number; // preguntes previstes (si encara se n'estan preparant)
  waiting?: boolean;
  footer?: ReactNode;
}) {
  const [explain, setExplain] = useState(false);
  const [grid, setGrid] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const count = Math.max(total ?? 0, questions.length);
  const question = questions[index];
  const attempt = question ? attempts[question.id] ?? {} : {};
  const revealed = Boolean(attempt.revealed);
  const checked = questions.filter((item) => attempts[item.id]?.revealed && item.correct);
  const right = checked.filter((item) => attempts[item.id]?.selected === item.correct).length;

  useEffect(() => { card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [index]);

  function go(next: number) {
    if (next < 0 || next >= count) return;
    setExplain(false);
    onIndex(next);
  }

  const status = (item: RunnerQuestion) => {
    const a = attempts[item.id];
    if (!a?.revealed) return a?.selected ? "answered" : "";
    if (!item.correct) return "void";
    return a.selected === item.correct ? "right" : "wrong";
  };

  return <div className="gci-runner" ref={card}>
    <div className="gci-runner-top">
      <button type="button" className="gci-runner-count" onClick={() => setGrid(true)} aria-label="Totes les preguntes">
        {Math.min(index + 1, count)} <span>/ {count}</span>
      </button>
      <div className="gci-runner-bar" aria-hidden="true"><span style={{ width: `${count ? (checked.length / count) * 100 : 0}%` }} /></div>
      <span className="gci-runner-score" title="Encerts sobre corregides">{right}/{checked.length} ✓</span>
    </div>

    {question ? <article className={`gci-card${revealed ? " is-revealed" : ""}`} key={question.id}>
      <header className="gci-card-head">
        <span>{question.label}</span>
        {question.topicSlug ? <Link to={`/gci/temari/${question.topicSlug}`}>{question.topicLabel}</Link> : question.topicLabel && <span>{question.topicLabel}</span>}
      </header>
      <h3 className="gci-card-q">{question.question}</h3>
      <div className="gci-card-options" role="radiogroup" aria-label="Opcions">
        {question.options.map((option, i) => {
          const selected = attempt.selected === option.id;
          const isRight = revealed && question.correct === option.id;
          const isWrong = revealed && selected && Boolean(question.correct) && question.correct !== option.id;
          return <button key={option.id} type="button" role="radio" aria-checked={selected} disabled={revealed}
            className={`gci-card-option${selected ? " selected" : ""}${isRight ? " right" : ""}${isWrong ? " wrong" : ""}`}
            onClick={() => onAttempt(question.id, { selected: option.id })}>
            <b>{LETTERS[i]}</b><span>{option.text}</span>
          </button>;
        })}
      </div>
      {revealed && <p className={`gci-card-result ${!question.correct ? "void" : attempt.selected === question.correct ? "right" : "wrong"}`} role="status">
        {!question.correct ? "Pregunta anul·lada: no puntua." : attempt.selected === question.correct ? "Correcta!" : `Incorrecta. La bona és la ${LETTERS[question.options.findIndex((o) => o.id === question.correct)]}.`}
      </p>}
      <div className="gci-card-actions">
        {!revealed
          ? <button type="button" className="gci-btn primary" disabled={!attempt.selected} onClick={() => onAttempt(question.id, { ...attempt, revealed: true })}>Comprova</button>
          : <button type="button" className="gci-btn" onClick={() => onAttempt(question.id, {})}>Torna-hi</button>}
        <button type="button" className="gci-btn" disabled={!revealed} onClick={() => setExplain(true)}>Per què?</button>
      </div>
    </article> : <div className="gci-card gci-card-wait">{waiting ? <p>Preparant la pregunta {index + 1}…</p> : <p className="muted">No hi ha preguntes.</p>}</div>}

    <nav className="gci-runner-nav" aria-label="Navegació">
      <button type="button" className="gci-btn" disabled={index <= 0} onClick={() => go(index - 1)}>← Anterior</button>
      <button type="button" className={`gci-btn${revealed ? " primary" : ""}`} disabled={index >= count - 1} onClick={() => go(index + 1)}>Següent →</button>
    </nav>
    {footer}

    {explain && question && <Sheet title={`${question.label} · Per què?`} onClose={() => setExplain(false)}>
      <ol className="gci-explain">
        {question.options.map((option, i) => {
          const isRight = question.correct === option.id;
          return <li key={option.id} className={isRight ? "right" : question.correct ? "wrong" : ""}>
            <p className="gci-explain-head"><b>{LETTERS[i]}</b> <em>{isRight ? "Correcta" : question.correct ? "Falsa" : "Anul·lada"}</em>{attempt.selected === option.id && <small> · la teva</small>}</p>
            <p className="gci-explain-option">{option.text}</p>
            {option.explanation && <p>{option.explanation}</p>}
          </li>;
        })}
      </ol>
      {question.keyFact && <div className="gci-explain-key"><h4>La clau</h4><p>{question.keyFact}</p></div>}
      {question.refs && question.refs.length > 0 && <div className="gci-explain-key"><h4>Llegeix-ho a la norma</h4><LawRefButtons refs={question.refs} /></div>}
    </Sheet>}

    {grid && <Sheet title="Totes les preguntes" onClose={() => setGrid(false)}>
      <div className="gci-grid">
        {Array.from({ length: count }, (_, i) => {
          const item = questions[i];
          return <button key={i} type="button" disabled={!item} className={`${item ? status(item) : "pending"}${i === index ? " current" : ""}`} onClick={() => { setGrid(false); go(i); }}>{i + 1}</button>;
        })}
      </div>
      <p className="muted small gci-grid-legend"><span className="right" /> encertada <span className="wrong" /> fallada <span className="answered" /> sense comprovar</p>
    </Sheet>}
  </div>;
}
