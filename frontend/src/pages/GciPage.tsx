import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../api";
import { GciLogo } from "../components/GciLogo";
import { TutorChat } from "../components/TutorChat";
import { LawRefButtons } from "../components/GciLawViewer";
import { BLOCKS, EXAMS, META, SOURCES, TOPICS, blockForTopic, sourcesForTopic, topicBySlug } from "../gci/content";
import type { GciTopic as GciTopicInfo } from "../gci/content";
import { summaryFor } from "../gci/summaries";
import { useAssistContext } from "../gci/assistContext";
import { usePageHighlights } from "../highlights";
import { useGlossary } from "../glossary/store";
import { useStudyDocuments } from "../study/documents";

const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const ICONS = {
  topics: "M5 4h14v16H5zM9 4v16M12 8h4M12 12h4M12 16h3",
  sources: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4",
  exams: "M5 4h14v16H5zM8 9h8M8 13h8M8 17h5M9 4V2h6v2",
  quiz: "M12 3a9 9 0 100 18 9 9 0 000-18zM9.6 9.6a2.4 2.4 0 114.2 1.6c-.8.8-1.8 1.2-1.8 2.4M12 17v.01",
  documents: "M4 6h6l2 2h8v11H4zM12 10.5v6M9 13.5h6",
  drawer: "M4 5h16v14H4zM4 13h5l1 2h4l1-2h5",
  glossary: "M5 4h14v16H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12M9.2 13L12 6.5l2.8 6.5M10.2 10.8h3.6",
  test: "M5 3h14v18H5zM8 8l1.5 1.5L12 6M14 8h3M8 14l1.5 1.5L12 12M14 14h3",
  docs: "M4 4h11l5 5v11H4zM15 4v5h5M8 13h8M8 17h6",
};

function HomeTile({ to, icon, title, text, count }: { to: string; icon: keyof typeof ICONS; title: string; text: string; count?: number }) {
  return <Link to={to} className={`tile tile-${icon}`}>
    <span className="tile-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ICONS[icon]} /></svg></span>
    <span className="tile-text"><strong>{title}</strong><span>{text}</span></span>
    {count !== undefined && <span className="tile-count">{count}</span>}
  </Link>;
}

function useMarks() {
  const [marks, setMarks] = useState<Record<string, number>>({});
  useEffect(() => void api.gciMarks().then(setMarks).catch(() => undefined), []);
  function setMark(key: string, level: number) {
    const before = marks;
    setMarks((current) => {
      const next = { ...current };
      if (level) next[key] = level;
      else delete next[key];
      return next;
    });
    api.setGciMark(key, level).catch(() => setMarks(before));
  }
  return { marks, setMark };
}

export function GciHome() {
  const glossary = useGlossary("gci");
  const documents = useStudyDocuments("gci");
  return <section className="aws gci aws-home">
    <div className="gci-hero">
      <GciLogo />
      <h1>Oposicions GSI A2</h1>
      <p>Temari complet, fonts, exàmens oficials i estudi assistit per preparar la convocatòria 2026.</p>
      <small>{META.notice}</small>
    </div>
    <nav className="aws-tiles" aria-label="Seccions de GCI">
      <HomeTile to="/gci/temari" icon="topics" title="Temari" text="Els quatre blocs, tema per tema i amb subtemes" count={TOPICS.length} />
      <HomeTile to="/gci/preguntes" icon="test" title="Test oficial" text="105 preguntes, correcció i explicació de cada opció" count={105} />
      <HomeTile to="/gci/documentacio" icon="docs" title="Documentació" text="Normativa, Constitució, Estatut i textos per estudiar" />
      <HomeTile to="/gci/fonts" icon="sources" title="Fonts" text="BOE, INAP, normativa i documentació tècnica" count={SOURCES.length} />
      <HomeTile to="/gci/examens" icon="exams" title="Exàmens" text="Qüestionaris, solucions i supòsits oficials" count={EXAMS.length} />
      <HomeTile to="/gci/subratllats" icon="test" title="Subratllats" text="El que has marcat i un test nou de tot plegat" />
      <HomeTile to="/gci/quiz" icon="quiz" title="Quiz" text="Preguntes noves per bloc, tema i nivell" />
      <HomeTile to="/gci/documents" icon="documents" title="Els meus documents" text="Mira els que hi ha, afegeix-ne o treu-ne" count={documents?.length} />
      <HomeTile to="/gci/calaix" icon="drawer" title="Calaix de sastre" text="Les respostes del tutor que has desat" />
      <HomeTile to="/gci/glossari" icon="glossary" title="Glossari" text="Lleis, sigles i conceptes, amb una explicació breu" count={glossary?.length} />
    </nav>
  </section>;
}

// Estat de cada punt del temari: es desa com a marca «topic:<tema>:p<n>».
const POINT_STATES = [
  { level: 0, label: "Per estudiar" },
  { level: 2, label: "Estudiat" },
  { level: 4, label: "Ho domino" },
] as const;
const pointKey = (slug: string, index: number) => `topic:${slug}:p${index}`;
const pointState = (level: number | undefined) => (level ?? 0) >= 4 ? 4 : (level ?? 0) >= 2 ? 2 : 0;

function progressOf(topic: GciTopicInfo, marks: Record<string, number>) {
  const levels = topic.subtopics.map((_, index) => pointState(marks[pointKey(topic.slug, index)]));
  return { total: levels.length, studied: levels.filter((level) => level >= 2).length, mastered: levels.filter((level) => level >= 4).length };
}

function sumProgress(items: { total: number; studied: number; mastered: number }[]) {
  return items.reduce((all, item) => ({ total: all.total + item.total, studied: all.studied + item.studied, mastered: all.mastered + item.mastered }), { total: 0, studied: 0, mastered: 0 });
}

function Progress({ total, studied, mastered, compact = false }: { total: number; studied: number; mastered: number; compact?: boolean }) {
  const pct = (n: number) => total ? `${(n / total) * 100}%` : "0%";
  return <div className={`gci-progress${compact ? " compact" : ""}`}>
    <div className="gci-progress-bar" aria-hidden="true">
      <span className="mastered" style={{ width: pct(mastered) }} />
      <span className="studied" style={{ width: pct(studied - mastered) }} />
    </div>
    <span className="gci-progress-text">{studied} de {total} punts estudiats{mastered ? ` · ${mastered} dominats` : ""}</span>
  </div>;
}

function PointStatus({ value, onChange }: { value: number; onChange: (level: number) => void }) {
  return <span className="gci-point-status" role="group" aria-label="Estat del punt">
    {POINT_STATES.map((state) => <button key={state.level} type="button" className={`st-${state.level}`} aria-pressed={value === state.level} onClick={() => onChange(state.level)}>{state.label}</button>)}
  </span>;
}

export function GciTopics() {
  const [query, setQuery] = useState("");
  const { marks } = useMarks();
  const q = norm(query.trim());
  const blocks = useMemo(() => BLOCKS.map((block) => ({
    ...block,
    topics: block.topics.filter((topic) => !q || norm(`${topic.title} ${topic.summary} ${topic.subtopics.join(" ")}`).includes(q)),
  })).filter((block) => block.topics.length), [q]);
  const overall = sumProgress(TOPICS.map((topic) => progressOf(topic, marks)));
  return <section className="aws gci">
    <h1>Temari GSI A2 2026</h1>
    <p className="lead">Els temes del programa oficial, cadascun amb un resum per punts. Obre un tema, llegeix el resum de cada punt i marca'l com a estudiat o dominat.</p>
    <Progress {...overall} />
    <input type="search" className="aws-search" placeholder="Cerca un tema o subtema…" aria-label="Cerca dins el temari" value={query} onChange={(event) => setQuery(event.target.value)} />
    {blocks.map((block) => {
      const blockProgress = sumProgress(BLOCKS.find((b) => b.slug === block.slug)!.topics.map((topic) => progressOf(topic, marks)));
      return <div key={block.slug} className="aws-group gci-block">
        <h2>Bloc {block.number} · {block.title}</h2>
        <p>{block.description}</p>
        <Progress {...blockProgress} compact />
        <ol className="gci-topic-list">
          {block.topics.map((topic) => {
            const progress = progressOf(topic, marks);
            const done = progress.total > 0 && progress.studied === progress.total;
            return <li key={topic.slug} className={`gci-topic-row${done ? " done" : ""}`}>
              <Link to={`/gci/temari/${topic.slug}`}>
                <span className="gci-topic-num">{topic.number}</span>
                <span className="gci-topic-name"><strong>{topic.title}</strong><small>{progress.studied}/{progress.total} punts{progress.mastered ? ` · ${progress.mastered} dominats` : ""}</small></span>
                <span className="gci-topic-mini" aria-hidden="true"><span style={{ width: `${progress.total ? (progress.studied / progress.total) * 100 : 0}%` }} /></span>
              </Link>
            </li>;
          })}
        </ol>
      </div>;
    })}
    {!blocks.length && <p className="muted">Cap tema no coincideix amb la cerca.</p>}
  </section>;
}

export function GciTopic() {
  const { slug = "" } = useParams();
  const topic = topicBySlug(slug);
  const block = blockForTopic(slug);
  const { marks, setMark } = useMarks();
  const mine = usePageHighlights();
  const summary = topic ? summaryFor(topic.slug) : undefined;
  useAssistContext(topic && block ? {
    service: `Bloc ${block.number} · Tema ${topic.number} · ${topic.title}`,
    concept: `${summary?.idea ?? topic.summary}\n${topic.subtopics.map((subtopic, i) => `${i + 1}. ${subtopic}: ${summary?.parts[i]?.points.join(" ") ?? ""}`).join("\n")}`,
    label: `Tema ${topic.number} · ${topic.title}`,
  } : null);
  if (!topic || !block) return <NotFound />;
  const sources = sourcesForTopic(topic);
  const progress = progressOf(topic, marks);
  const service = `Bloc ${block.number} · Tema ${topic.number} · ${topic.title}`;
  const index = TOPICS.findIndex((item) => item.slug === topic.slug);
  const prev = TOPICS[index - 1];
  const next = TOPICS[index + 1];
  return <section className="aws gci aws-page gci-topic" key={topic.slug}>
    <p className="aws-cat"><Link to="/gci/temari">Temari</Link> · Bloc {block.number} · Tema {topic.number}</p>
    <h1>{topic.title}</h1>
    <p className="lead">{summary?.idea ?? topic.summary}</p>
    <Progress {...progress} />
    <p className="gci-hl-tip"><span className="gci-hl-swatch" aria-hidden="true" /> Selecciona qualsevol frase i prem <b>Subratlla</b>: és el que després et preguntaré als tests. {mine.length > 0 && <Link to={`/gci/subratllats?tema=${topic.slug}`}>{mine.length} subratllats en aquest tema →</Link>}</p>

    <h2>Punts a estudiar</h2>
    <ol className="gci-points">
      {topic.subtopics.map((subtopic, i) => {
        const key = pointKey(topic.slug, i);
        const value = pointState(marks[key]);
        const part = summary?.parts[i];
        return <li key={key} className={`gci-point st-${value}`}>
          <details open={value < 4}>
            <summary><span className="gci-point-num">{i + 1}</span><span className="gci-point-title">{subtopic}</span></summary>
            {part ? <ul className="gci-point-summary">{part.points.map((point) => <li key={point}>{point}</li>)}</ul> : <p className="muted">Encara no hi ha resum d'aquest punt.</p>}
            {part?.refs && <LawRefButtons refs={part.refs} />}
          </details>
          <PointStatus value={value} onChange={(level) => setMark(key, level)} />
        </li>;
      })}
    </ol>

    <h2>Practica</h2>
    <p className="quiz-cta-wrap">
      <Link to={`/gci/subratllats?tema=${topic.slug}`} className="quiz-cta">Test del que he subratllat</Link>
      <Link to={`/gci/preguntes?ordre=tema&tema=${topic.slug}`} className="quiz-cta">Preguntes oficials d'aquest tema</Link>
      <Link to={`/gci/quiz?tema=${encodeURIComponent(service)}`} className="quiz-cta">Genera un quiz nou</Link>
    </p>
    <p className="muted small">Tens un dubte mentre llegeixes? Toca el botó <b>?</b> de baix: l'assistent sap que ets en aquest tema.</p>

    {sources.length > 0 && <details className="gci-topic-sources">
      <summary>Fonts oficials per consultar ({sources.length})</summary>
      <ul className="gci-links">{sources.map((source) => <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}<span>{source.official ? "Font oficial" : source.kind}</span></a></li>)}</ul>
    </details>}

    <nav className="gci-topic-nav" aria-label="Altres temes">
      {prev ? <Link to={`/gci/temari/${prev.slug}`}>← {prev.title}</Link> : <span />}
      {next ? <Link to={`/gci/temari/${next.slug}`}>{next.title} →</Link> : <span />}
    </nav>
  </section>;
}

export function GciSources() {
  const kinds = [...new Set(SOURCES.map((source) => source.kind))];
  return <section className="aws gci">
    <h1>Fonts d'estudi</h1>
    <p className="lead">Primer, el programa i la normativa oficials; després, documentació tècnica fiable per desenvolupar els continguts.</p>
    {kinds.map((kind) => <div key={kind} className="aws-group"><h2>{kind}</h2><ul className="gci-source-grid">
      {SOURCES.filter((source) => source.kind === kind).map((source) => <li key={source.id} className="gci-source-card"><a href={source.url} target="_blank" rel="noreferrer"><strong>{source.title}</strong><span>{source.description}</span><small>{source.official ? "Oficial · Obre la font ↗" : "Documentació de referència · Obre ↗"}</small></a></li>)}
    </ul></div>)}
  </section>;
}

export function GciExams() {
  const cases = [
    { title: "Supòsit 1 · ODISEA", description: "Liquidació de despeses i dietes dels viatges oficials, integració amb el Registre Central de Factures i flux d'aprovació.", tasks: ["Diagrama de context i factors crítics d'èxit", "Arquitectura lògica i mòduls", "Model entitat-relació", "Git, proves i desplegaments", "Planificació Scrum i rols"] },
    { title: "Supòsit 2 · Servei digital 24×7", description: "Desplegament d'una aplicació ciutadana amb 10 TB mensuals, alta disponibilitat, seguretat, IA i certificació ENS.", tasks: ["Arquitectura de xarxa, accessos i perfils", "Posada en producció, monitoratge i retrocés", "Atacs i mesures de protecció", "Quadre de comandament amb IA", "Categorització i mesures ENS"] },
  ];
  return <section className="aws gci">
    <h1>Exàmens oficials</h1>
    <p className="lead">Material publicat per l'INAP de l'ingrés lliure GSI: prova celebrada el 23 de maig de 2026.</p>
    <ul className="gci-exams">{EXAMS.map((exam) => <li key={exam.id} className="gci-exam-card"><a href={exam.url} target="_blank" rel="noreferrer"><strong>{exam.title}</strong><span>{exam.description}</span><small>INAP · Obre el document oficial ↗</small></a></li>)}</ul>
    <p className="quiz-cta-wrap"><Link to="/gci/preguntes" className="quiz-cta">Practica ara el qüestionari oficial</Link></p>
    <h2>Supòsits pràctics del segon exercici</h2>
    <div className="gci-case-grid">{cases.map((item) => <article key={item.title} className="gci-case-card"><h3>{item.title}</h3><p>{item.description}</p><ol>{item.tasks.map((task) => <li key={task}>{task}</li>)}</ol><details><summary>Prepara'l amb el tutor</summary><TutorChat mode="gci" service={item.title} concept={`${item.description}\nTasques: ${item.tasks.join("; ")}`} autoStart={false} placeholder="Demana una estructura de resposta, un diagrama o una correcció…" /></details></article>)}</div>
    <p className="gci-notice">Els enllaços porten directament a l'INAP. La fitxa de la convocatòria reuneix també els criteris de correcció i altres acords del procés.</p>
  </section>;
}

function NotFound() {
  return <section className="aws gci"><p className="muted">No hi ha aquest tema.</p></section>;
}
