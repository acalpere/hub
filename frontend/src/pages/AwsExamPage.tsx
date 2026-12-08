import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { api, type AwsExamMiss, type GciTestQuestion } from "../api";
import { GciTestRunner, type RunnerAttempt, type RunnerQuestion } from "../components/GciTestRunner";
import { useAssistContext } from "../gci/assistContext";
import { EXAM_DOMAINS, EXAM_QUESTIONS, SECONDS_PER_QUESTION, clock, examDomain, examPlan, type ExamDomainKey } from "../aws/exam";

const BATCH = 5; // preguntes que es preparen alhora (en paral·lel)
const AHEAD = 3; // quan en queden tan poques per davant, se'n preparen 5 més
const EXAM_KEY = "aws-exam-v1";
const RESULTS_KEY = "aws-exam-results-v1";
const ASKED_KEY = "aws-exam-asked-v1";
const SIZES = [{ n: EXAM_QUESTIONS, label: "Complet", note: "75 preguntes · 3 h" }, { n: 25, label: "Curt", note: "25 preguntes · 1 h" }, { n: 10, label: "Exprés", note: "10 preguntes · 24 min" }];

interface ExamQuestion extends RunnerQuestion { domain: ExamDomainKey; raw: GciTestQuestion; missId?: number }
interface Exam {
  id: string;
  kind: "exam" | "review";
  total: number;
  plan: ExamDomainKey[];
  seed: number;
  questions: ExamQuestion[];
  attempts: Record<string, RunnerAttempt>;
  index: number;
  startedAt: number;
  finishedAt?: number;
}
interface DomainScore { right: number; answered: number }
interface ExamResult { at: number; kind: Exam["kind"]; total: number; right: number; answered: number; seconds: number; domains: Record<string, DomainScore> }

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
}

function toQuestion(raw: GciTestQuestion, domain: string, n: number, examId: string, missId?: number): ExamQuestion {
  const key = examDomain(domain).key;
  return {
    id: `${examId}-${n}`,
    label: `Pregunta ${n + 1}`,
    question: raw.question,
    options: raw.options.map((text, i) => ({ id: String.fromCharCode(97 + i), text, explanation: raw.explanations[i] ?? "" })),
    correct: String.fromCharCode(97 + raw.correct),
    topicLabel: [examDomain(key).short, raw.topic].filter(Boolean).join(" · "),
    domain: key,
    raw,
    missId,
  };
}

function score(exam: Exam): ExamResult {
  const domains: Record<string, DomainScore> = {};
  let right = 0, answered = 0;
  for (const q of exam.questions) {
    const attempt = exam.attempts[q.id];
    if (!attempt?.revealed) continue;
    const ok = attempt.selected === q.correct;
    const d = (domains[q.domain] ??= { right: 0, answered: 0 });
    d.answered += 1; answered += 1;
    if (ok) { d.right += 1; right += 1; }
  }
  const seconds = ((exam.finishedAt ?? Date.now()) - exam.startedAt) / 1000;
  return { at: exam.finishedAt ?? Date.now(), kind: exam.kind, total: exam.total, right, answered, seconds, domains };
}

const pct = (right: number, of: number) => (of ? Math.round((right / of) * 100) : 0);

function Elapsed({ since, questions }: { since: number; questions: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  const used = (now - since) / 1000;
  const budget = questions * SECONDS_PER_QUESTION;
  return <span className={`aws-exam-clock${used > budget ? " over" : ""}`} title="Temps de l'examen real: 2 min 24 s per pregunta">⏱ {clock(used)} <small>de {clock(budget)}</small></span>;
}

/** Resultat: nota, temps i encerts per domini de l'examen. */
function Results({ result, onReview, onAgain, onMisses, misses }: { result: ExamResult; onReview: () => void; onAgain: () => void; onMisses: () => void; misses: number }) {
  const mark = pct(result.right, result.answered);
  const budget = result.answered * SECONDS_PER_QUESTION;
  return <div className="aws-exam-results">
    <div className="aws-exam-mark">
      <strong className={mark >= 75 ? "pass" : "fail"}>{mark}%</strong>
      <span>{result.right} encertades de {result.answered}{result.answered < result.total ? ` (de ${result.total} previstes)` : ""}</span>
      <span>Temps: {clock(result.seconds)} · ritme de l'examen: {clock(budget)}</span>
      <small>{mark >= 75 ? "Per sobre del 75 %: zona d'aprovat." : "Per aprovar, apunta per sobre del 75 %."} L'examen real puntua de 100 a 1000 i s'aprova amb 750; no és un percentatge exacte.</small>
    </div>
    <h2>Per dominis</h2>
    <ul className="aws-exam-domains">
      {EXAM_DOMAINS.map((d) => {
        const s = result.domains[d.key];
        const p = s ? pct(s.right, s.answered) : 0;
        return <li key={d.key}>
          <span className="aws-exam-domain-name">{d.name} <small>{d.weight}% de l'examen</small></span>
          <span className="aws-exam-bar" aria-hidden="true"><span className={p >= 75 ? "pass" : "fail"} style={{ width: `${p}%` }} /></span>
          <span className="aws-exam-domain-score">{s ? `${s.right}/${s.answered} · ${p}%` : "—"}</span>
        </li>;
      })}
    </ul>
    <div className="aws-exam-actions">
      <button type="button" className="gci-btn" onClick={onReview}>Revisa les respostes</button>
      {misses > 0 && <button type="button" className="gci-btn" onClick={onMisses}>Repeteix les fallades ({misses})</button>}
      <button type="button" className="gci-btn primary" onClick={onAgain}>Nou simulacre</button>
    </div>
  </div>;
}

/**
 * Simulacre de l'examen AWS Solutions Architect - Professional (SAP-C02): preguntes originals
 * generades per dominis, de 5 en 5 mentre avances, una targeta cada vegada. Les fallades es
 * guarden per repetir-les.
 */
export function AwsExam() {
  const [exam, setExam] = useState<Exam | null>(() => load<Exam | null>(EXAM_KEY, null));
  const [results, setResults] = useState<ExamResult[]>(() => load<ExamResult[]>(RESULTS_KEY, []));
  const [misses, setMisses] = useState<AwsExamMiss[]>([]);
  const [generating, setGenerating] = useState(false);
  const [failures, setFailures] = useState(0);
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const busy = useRef(false);
  const run = useRef(0);

  const refreshMisses = useCallback(() => api.awsExamMisses().then(setMisses).catch(() => undefined), []);
  useEffect(() => { void refreshMisses(); }, [refreshMisses]);
  useEffect(() => { if (exam) localStorage.setItem(EXAM_KEY, JSON.stringify(exam)); else localStorage.removeItem(EXAM_KEY); }, [exam]);
  useEffect(() => { localStorage.setItem(RESULTS_KEY, JSON.stringify(results.slice(0, 30))); }, [results]);
  useEffect(() => () => { run.current += 1; }, []);

  const current = exam && !exam.finishedAt ? exam.questions[exam.index] : undefined;
  useAssistContext(current ? {
    service: "Simulacre SAP-C02",
    concept: `Pregunta del simulacre de l'examen AWS Solutions Architect Professional (domini: ${examDomain(current.domain).name}). ${current.question}\n${current.options.map((o, i) => `${"ABCD"[i]}) ${o.text}`).join("\n")}${exam?.attempts[current.id]?.revealed ? `\nResposta correcta: ${"ABCD"[current.raw.correct]}. ${current.raw.explanations.map((e, i) => `${"ABCD"[i]}: ${e}`).join(" ")}` : "\n(Encara no l'ha contestada: no li diguis la resposta, ajuda'l a raonar-la.)"}`,
    label: `${current.label} del simulacre`,
  } : null);

  // Prepara 5 preguntes més (en paral·lel, una per crida) quan en queden poques per davant.
  useEffect(() => {
    if (!exam || exam.kind !== "exam" || exam.finishedAt || busy.current || failures >= 2) return;
    const start = exam.questions.length;
    if (start >= exam.total || start - exam.index > AHEAD) return;
    const token = run.current;
    const examId = exam.id;
    const slots = exam.plan.slice(start, start + Math.min(BATCH, exam.total - start));
    const avoid = [...load<string[]>(ASKED_KEY, []), ...exam.questions.map((q) => q.raw.question)].map((q) => q.slice(0, 200)).slice(-60);
    busy.current = true;
    setGenerating(true);
    void Promise.allSettled(slots.map((domain, k) => api.awsExam(domain, exam.seed + start + k, avoid))).then((settled) => {
      if (run.current !== token) return; // simulacre deixat o acabat: no toca res
      busy.current = false;
      setGenerating(false);
      const fresh = settled.flatMap((r) => (r.status === "fulfilled" ? r.value.questions.slice(0, 1) : []));
      if (!fresh.length) {
        const reason = settled.find((r): r is PromiseRejectedResult => r.status === "rejected")?.reason as Error | undefined;
        setFailures((f) => f + 1);
        setError(reason?.message || "No he pogut preparar més preguntes.");
        return;
      }
      setFailures(0);
      setError("");
      localStorage.setItem(ASKED_KEY, JSON.stringify([...load<string[]>(ASKED_KEY, []), ...fresh.map((q) => q.question.slice(0, 200))].slice(-300)));
      setExam((e) => {
        if (!e || e.id !== examId) return e;
        const added = fresh.filter((q) => !e.questions.some((old) => old.raw.question === q.question));
        return { ...e, questions: [...e.questions, ...added.map((q, i) => toQuestion(q, q.domain, e.questions.length + i, e.id))] };
      });
    });
  }, [exam, failures]);

  // En acabar (totes contestades i no en falten), es desa el resultat.
  useEffect(() => {
    if (!exam || exam.finishedAt || !exam.questions.length) return;
    const all = exam.questions.length >= exam.total;
    if (all && exam.questions.every((q) => exam.attempts[q.id]?.revealed)) finish();
  }, [exam]); // eslint-disable-line react-hooks/exhaustive-deps

  function begin(kind: Exam["kind"], total: number) {
    run.current += 1;
    busy.current = false;
    setFailures(0);
    setError("");
    setReviewing(false);
    const id = `s${Date.now()}`;
    if (kind === "review") {
      const pick = [...misses].sort(() => Math.random() - 0.5).slice(0, total);
      setExam({ id, kind, total: pick.length, plan: [], seed: 0, attempts: {}, index: 0, startedAt: Date.now(),
        questions: pick.map((m, i) => toQuestion(m, m.domain, i, id, m.id)) });
      return;
    }
    setExam({ id, kind, total, plan: examPlan(total), seed: Math.floor(Math.random() * 1000), questions: [], attempts: {}, index: 0, startedAt: Date.now() });
  }

  function finish() {
    setExam((e) => {
      if (!e || e.finishedAt) return e;
      const done = { ...e, finishedAt: Date.now() };
      const result = score(done);
      if (result.answered) setResults((r) => [result, ...r]);
      return done;
    });
    void refreshMisses();
  }

  function leave() {
    run.current += 1;
    busy.current = false;
    setGenerating(false);
    setExam(null);
    setReviewing(false);
    void refreshMisses();
  }

  function onAttempt(qid: string, attempt: RunnerAttempt) {
    if (!exam) return;
    const question = exam.questions.find((q) => q.id === qid);
    if (question && attempt.revealed && !exam.attempts[qid]?.revealed) {
      const right = attempt.selected === question.correct;
      if (exam.kind === "exam" && !right) void api.addAwsExamMiss(question.domain, question.raw).catch(() => undefined);
      if (exam.kind === "review" && right && question.missId) void api.deleteAwsExamMiss(question.missId).catch(() => undefined);
    }
    setExam((e) => {
      if (!e) return e;
      const attempts = { ...e.attempts };
      if (attempt.selected) attempts[qid] = attempt; else delete attempts[qid];
      return { ...e, attempts };
    });
  }

  const missDomains = useMemo(() => EXAM_DOMAINS.map((d) => ({ ...d, n: misses.filter((m) => m.domain === d.key).length })).filter((d) => d.n), [misses]);

  if (exam) {
    const title = exam.kind === "review" ? "Repàs de fallades" : exam.total === EXAM_QUESTIONS ? "Simulacre complet" : `Simulacre curt de ${exam.total}`;
    const result = exam.finishedAt ? score(exam) : null;
    const waitingMore = exam.kind === "exam" && exam.questions.length < exam.total;
    return <section className="aws aws-page aws-exam">
      <header className="gci-runner-head">
        <p className="aws-cat">Simulacre Professional · SAP-C02</p>
        <h1>{result ? `Resultat: ${pct(result.right, result.answered)}%` : title}</h1>
        {!result && <p className="aws-exam-status muted small">
          <Elapsed since={exam.startedAt} questions={exam.total} />
          {generating && <span> · Preparant preguntes: en tens {exam.questions.length} de {exam.total}</span>}
        </p>}
        {exam.kind === "review" && !result && <p className="muted small">Les que encertis surten de la llista de fallades.</p>}
        {error && <p className="gci-error">{error} {failures >= 2 && <button type="button" className="link" onClick={() => { setFailures(0); setError(""); }}>Torna-ho a provar</button>}</p>}
      </header>
      {result && !reviewing
        ? <Results result={result} misses={misses.length} onReview={() => setReviewing(true)} onAgain={leave} onMisses={() => begin("review", misses.length)} />
        : <GciTestRunner
            questions={exam.questions}
            attempts={exam.attempts}
            total={result ? exam.questions.length : exam.total}
            waiting={waitingMore && failures < 2}
            index={Math.min(exam.index, Math.max(0, (result ? exam.questions.length : exam.total) - 1))}
            onIndex={(index) => setExam((e) => e && { ...e, index })}
            onAttempt={onAttempt}
            footer={<p className="gci-runner-exit">
              {result
                ? <button type="button" className="link" onClick={() => setReviewing(false)}>Torna al resultat</button>
                : <>
                    <button type="button" className="link" onClick={() => { if (window.confirm("Vols acabar ara? Es puntuen només les preguntes comprovades.")) { run.current += 1; busy.current = false; setGenerating(false); finish(); } }}>Acaba ara i puntua</button>
                    {" · "}
                    <button type="button" className="link" onClick={() => { if (window.confirm("Vols deixar el simulacre sense puntuar-lo?")) leave(); }}>Deixa'l</button>
                  </>}
            </p>}
          />}
    </section>;
  }

  return <section className="aws aws-page aws-exam">
    <h1>Simulacre Professional</h1>
    <p className="lead">Preguntes originals d'escenari, amb el nivell de l'examen AWS Certified Solutions Architect - Professional (SAP-C02), repartides pels quatre dominis oficials. Es preparen de 5 en 5 mentre avances.</p>
    <div className="gci-test-setup aws-exam-setup">
      <span className="aws-exam-setup-title">Tria el simulacre</span>
      <div className="aws-exam-sizes">
        {SIZES.map((s) => <button key={s.n} type="button" className={`aws-exam-size${s.n === EXAM_QUESTIONS ? " main" : ""}`} onClick={() => begin("exam", s.n)}>
          <strong>{s.label}</strong><span>{s.note}</span>
        </button>)}
      </div>
      <ul className="aws-exam-weights muted small">
        {EXAM_DOMAINS.map((d) => <li key={d.key}>{d.name}: {d.weight}%</li>)}
      </ul>
    </div>

    <h2>Preguntes fallades</h2>
    {misses.length === 0
      ? <p className="muted">Encara no n'hi ha. Les que fallis als simulacres es guarden aquí per repetir-les.</p>
      : <div className="gci-test-setup">
          <p className="aws-exam-miss-count">{misses.length} per repetir: {missDomains.map((d) => `${d.short} ${d.n}`).join(" · ")}</p>
          <span className="gci-count-pick aws-exam-miss-pick" role="group" aria-label="Quantes en vols repetir?">
            {[10, 25].filter((n) => n < misses.length).map((n) => <button key={n} type="button" onClick={() => begin("review", n)}>{n}</button>)}
            <button type="button" onClick={() => begin("review", misses.length)}>Totes ({misses.length})</button>
          </span>
        </div>}

    {results.length > 0 && <>
      <h2>Últims simulacres</h2>
      <ul className="aws-exam-history">
        {results.slice(0, 8).map((r) => <li key={r.at}>
          <span>{new Date(r.at).toLocaleDateString("ca", { day: "numeric", month: "short" })} · {r.kind === "review" ? "Repàs" : `${r.total} preguntes`}</span>
          <strong className={pct(r.right, r.answered) >= 75 ? "pass" : "fail"}>{pct(r.right, r.answered)}%</strong>
          <span className="muted">{r.right}/{r.answered} · {clock(r.seconds)}</span>
        </li>)}
      </ul>
    </>}
    <p className="muted small">També pots repassar el que has subratllat a <Link to="/aws/subratllats">Subratllats</Link>, amb preguntes de nivell Associate.</p>
  </section>;
}
