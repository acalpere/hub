import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api, type GciTestQuestion } from "../api";
import { GciTestRunner, type RunnerAttempt, type RunnerQuestion } from "../components/GciTestRunner";
import { awsMaterial, awsPage, useAwsHighlights } from "../aws/highlights";

const BATCH = 5;
const COUNTS = [10, 20, 30, 40, 50];
const TEST_KEY = "aws-highlight-test-v1";
const ASKED_KEY = "aws-highlight-asked-v1";

interface SavedTest { id: string; scope: string; total: number; questions: RunnerQuestion[]; attempts: Record<string, RunnerAttempt>; index: number }

function loadTest(): SavedTest | null {
  try { return JSON.parse(localStorage.getItem(TEST_KEY) || "null"); } catch { return null; }
}
function asked(): string[] {
  try { return JSON.parse(localStorage.getItem(ASKED_KEY) || "[]"); } catch { return []; }
}

function toRunner(item: GciTestQuestion, n: number, testId: string): RunnerQuestion {
  return {
    id: `${testId}-${n}`,
    label: `Pregunta ${n + 1}`,
    question: item.question,
    options: item.options.map((text, i) => ({ id: String.fromCharCode(97 + i), text, explanation: item.explanations[i] ?? "" })),
    correct: String.fromCharCode(97 + item.correct),
    topicLabel: item.topic || undefined,
  };
}

/** Subratllats d'AWS i test de repàs de nivell Solutions Architect Associate, amb preguntes noves cada vegada. */
export function AwsHighlights() {
  const [params, setParams] = useSearchParams();
  const { items, loaded, remove } = useAwsHighlights();
  const scope = params.get("pagina") || "";
  const [count, setCount] = useState(20);
  const [test, setTest] = useState<SavedTest | null>(loadTest);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const run = useRef(0);

  useEffect(() => { if (test) localStorage.setItem(TEST_KEY, JSON.stringify(test)); else localStorage.removeItem(TEST_KEY); }, [test]);
  useEffect(() => () => { run.current += 1; }, []);

  const inScope = useMemo(() => items.filter((item) => !scope || item.topic === scope), [items, scope]);
  const pages = useMemo(() => [...new Set(items.map((item) => item.topic))], [items]);

  async function start() {
    if (!inScope.length) return;
    const id = `t${Date.now()}`;
    const token = ++run.current;
    setError("");
    setTest({ id, scope, total: count, questions: [], attempts: {}, index: 0 });
    setGenerating(true);
    const seen = asked();
    const made: GciTestQuestion[] = [];
    let failures = 0;
    while (made.length < count && run.current === token) {
      try {
        const { questions } = await api.awsTest(awsMaterial(inScope), Math.min(BATCH, count - made.length), [...seen, ...made.map((q) => q.question)].slice(-120));
        if (run.current !== token) return;
        const fresh = questions.filter((q) => !made.some((m) => m.question === q.question));
        const offset = made.length;
        made.push(...fresh);
        setTest((t) => t && t.id === id ? { ...t, questions: [...t.questions, ...fresh.map((q, i) => toRunner(q, offset + i, id))] } : t);
        failures = 0;
      } catch (e) {
        if (++failures >= 2) { setError((e as Error).message || "No he pogut preparar més preguntes."); break; }
      }
    }
    if (run.current !== token) return;
    localStorage.setItem(ASKED_KEY, JSON.stringify([...seen, ...made.map((q) => q.question)].slice(-200)));
    setTest((t) => t && t.id === id ? { ...t, total: t.questions.length } : t);
    setGenerating(false);
  }

  function stop() {
    run.current += 1;
    setGenerating(false);
    setTest(null);
  }

  if (test) {
    const checked = test.questions.filter((q) => test.attempts[q.id]?.revealed);
    const right = checked.filter((q) => test.attempts[q.id]?.selected === q.correct).length;
    const finished = !generating && test.questions.length > 0 && checked.length === test.questions.length;
    return <section className="aws aws-page">
      <header className="gci-runner-head">
        <p className="aws-cat">Test dels subratllats · nivell Solutions Architect Associate{test.scope ? ` · ${awsPage(test.scope).name}` : ""}</p>
        <h1>{finished ? `Resultat: ${right} de ${checked.length}` : "Examen de repàs"}</h1>
        {generating && <p className="muted small">Preparant preguntes noves: {test.questions.length} de {test.total}. Pots anar començant.</p>}
        {error && <p className="gci-error">{error}</p>}
      </header>
      <GciTestRunner
        questions={test.questions}
        attempts={test.attempts}
        total={generating ? test.total : test.questions.length}
        waiting={generating}
        index={test.index}
        onIndex={(index) => setTest((t) => t && { ...t, index })}
        onAttempt={(qid, attempt) => setTest((t) => { if (!t) return t; const attempts = { ...t.attempts }; if (attempt.selected) attempts[qid] = attempt; else delete attempts[qid]; return { ...t, attempts }; })}
        footer={<p className="gci-runner-exit"><button type="button" className="link" onClick={() => { if (finished || window.confirm("Vols deixar aquest test?")) stop(); }}>{finished ? "Fes-ne un altre" : "Deixa el test"}</button></p>}
      />
    </section>;
  }

  return <section className="aws aws-page gci-highlights">
    <h1>Els meus subratllats</h1>
    <p className="lead">El que has subratllat als apunts d'AWS. D'aquí surten els tests de repàs: preguntes noves cada vegada, amb el nivell de l'examen Solutions Architect Associate.</p>
    <div className="gci-test-setup">
      <label>De què?
        <select value={scope} onChange={(event) => { const copy = new URLSearchParams(params); if (event.target.value) copy.set("pagina", event.target.value); else copy.delete("pagina"); setParams(copy, { replace: true }); }}>
          <option value="">Tot ({items.length})</option>
          {pages.map((key) => <option key={key} value={key}>{awsPage(key).name} ({items.filter((item) => item.topic === key).length})</option>)}
        </select>
      </label>
      <label>Quantes preguntes?
        <span className="gci-count-pick" role="group">{COUNTS.map((n) => <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}>{n}</button>)}</span>
      </label>
      <button type="button" className="gci-btn primary" disabled={!inScope.length} onClick={() => void start()}>Fes-me l'examen</button>
    </div>
    {loaded && !items.length && <p className="muted">Encara no has subratllat res. Obre un <Link to="/aws/serveis">servei</Link>, selecciona una frase i prem «Subratlla».</p>}
    {pages.filter((key) => !scope || key === scope).map((key) => <div key={key} className="gci-hl-group">
      <h2><Link to={awsPage(key).link}>{awsPage(key).name}</Link></h2>
      <ul>{inScope.filter((item) => item.topic === key).map((item) => <li key={item.id}>
        <span><mark className="gci-hl">{item.text}</mark></span>
        <button type="button" className="gci-hl-del" aria-label="Treu el subratllat" onClick={() => void remove(item.id)}>×</button>
      </li>)}</ul>
    </div>)}
  </section>;
}
