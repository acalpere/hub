import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { api } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { CenterSpinner } from "../components/LoadingSpinner";
import { DocumentTopics, isDocumentTopic } from "../study/documents";
import { QUIZ_TOPICS } from "../tfm/content";

const LEVELS = [
  { value: "basic", name: "Bàsic" },
  { value: "intermedi", name: "Intermedi" },
  { value: "avancat", name: "Avançat" },
  { value: "pro", name: "Defensa exigent" },
];

export function TfmStudy() {
  const [params, setParams] = useSearchParams();
  const asked = params.get("tema") ?? "";
  const initial = QUIZ_TOPICS.includes(asked) || isDocumentTopic(asked) ? params.get("tema")! : "Visió global del TFM";
  const [topic, setTopic] = useState(initial);
  const [level, setLevel] = useState(params.get("nivell") ?? "pro");
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cards, setCards] = useState<{ question: string; answer: string }[]>([]);
  const [open, setOpen] = useState<Set<number>>(new Set());

  async function run(event?: FormEvent) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    try {
      setCards((await api.tfmQuiz(topic, level, count)).cards);
      setOpen(new Set());
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="aws tfm study">
      <h1>Quiz de defensa</h1>
      <p className="study-note">Les preguntes es generen a partir de la memòria actual i dels documents que hi has afegit. Inclouen decisions, alternatives, mètriques, resultats i limitacions; no només definicions.</p>
      <form className="study-form" onSubmit={(event) => void run(event)}>
        <label>Tema
          <select value={topic} onChange={(event) => { setTopic(event.target.value); setParams({ tema: event.target.value, nivell: level }, { replace: true }); }}>
            <option>Visió global del TFM</option>
            {QUIZ_TOPICS.map((item) => <option key={item}>{item}</option>)}
            <DocumentTopics area="tfm" selected={topic} />
          </select>
        </label>
        <label>Profunditat
          <select value={level} onChange={(event) => { setLevel(event.target.value); setParams({ tema: topic, nivell: event.target.value }, { replace: true }); }}>
            {LEVELS.map((item) => <option key={item.value} value={item.value}>{item.name}</option>)}
          </select>
        </label>
        <div className="study-actions">
          <button type="submit" disabled={busy}>{busy ? "Preparant…" : "Fes el quiz"}</button>
          {busy && <CenterSpinner label="Preparant les preguntes…" />}
          <select value={count} onChange={(event) => setCount(Number(event.target.value))} aria-label="Nombre de preguntes">
            {[3, 5, 8, 10].map((value) => <option key={value} value={value}>{value} preguntes</option>)}
          </select>
        </div>
      </form>
      <ErrorMessage message={error} />
      {cards.length > 0 && (
        <>
          <ol className="cards">
            {cards.map((card, index) => (
              <li key={index} className="card-qa">
                <p className="q"><span className="n">{index + 1}</span><span>{card.question}</span></p>
                {open.has(index) && <p className="a">{card.answer}</p>}
                <button type="button" className="link" onClick={() => setOpen((current) => { const next = new Set(current); if (next.has(index)) next.delete(index); else next.add(index); return next; })}>{open.has(index) ? "Amaga la resposta" : "Mostra la resposta"}</button>
              </li>
            ))}
          </ol>
          <p><button type="button" className="ghost" disabled={busy} onClick={() => void run()}>Altres preguntes</button></p>
        </>
      )}
    </section>
  );
}
