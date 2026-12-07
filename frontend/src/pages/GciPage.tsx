import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { api } from "../api";
import { GciLogo } from "../components/GciLogo";
import { TutorChat } from "../components/TutorChat";
import { BLOCKS, EXAMS, META, SOURCES, TOPICS, blockForTopic, sourcesForTopic, topicBySlug } from "../gci/content";

const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const LEVEL_NAMES = ["", "No en tinc idea", "Poc", "Prou bé", "El domino"];
const ICONS = {
  topics: "M5 4h14v16H5zM9 4v16M12 8h4M12 12h4M12 16h3",
  sources: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4",
  exams: "M5 4h14v16H5zM8 9h8M8 13h8M8 17h5M9 4V2h6v2",
  quiz: "M12 3a9 9 0 100 18 9 9 0 000-18zM9.6 9.6a2.4 2.4 0 114.2 1.6c-.8.8-1.8 1.2-1.8 2.4M12 17v.01",
  drawer: "M4 5h16v14H4zM4 13h5l1 2h4l1-2h5",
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

function Knowledge({ value, onChange }: { value: number; onChange: (level: number) => void }) {
  return <span className="know" role="group" aria-label="Nivell de coneixement">
    {[1, 2, 3, 4].map((level) => <button key={level} type="button" className={`know-dot lv-${level}${value === level ? " on" : ""}`} title={LEVEL_NAMES[level]} aria-label={LEVEL_NAMES[level]} aria-pressed={value === level} onClick={() => onChange(value === level ? 0 : level)} />)}
  </span>;
}

export function GciHome() {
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
      <HomeTile to="/gci/quiz" icon="quiz" title="Quiz" text="Preguntes noves per bloc, tema i nivell" />
      <HomeTile to="/gci/calaix" icon="drawer" title="Calaix de sastre" text="Les respostes del tutor que has desat" />
    </nav>
  </section>;
}

export function GciTopics() {
  const [query, setQuery] = useState("");
  const { marks, setMark } = useMarks();
  const q = norm(query.trim());
  const blocks = useMemo(() => BLOCKS.map((block) => ({
    ...block,
    topics: block.topics.filter((topic) => !q || norm(`${topic.title} ${topic.summary} ${topic.subtopics.join(" ")}`).includes(q)),
  })).filter((block) => block.topics.length), [q]);
  return <section className="aws gci">
    <h1>Temari GSI A2 2026</h1>
    <p className="lead">Els 58 temes del programa oficial, desglossats en els punts concrets que cal estudiar.</p>
    <input type="search" className="aws-search" placeholder="Cerca un tema o subtema…" aria-label="Cerca dins el temari" value={query} onChange={(event) => setQuery(event.target.value)} />
    {blocks.map((block) => <div key={block.slug} className="aws-group gci-block">
      <h2>Bloc {block.number} · {block.title}</h2>
      <p>{block.description}</p>
      <ul className="mini-cards">
        {block.topics.map((topic) => {
          const key = `topic:${topic.slug}`;
          return <li key={topic.slug} className={`mini-card lv-${marks[key] ?? 0}`}>
            <Link to={`/gci/temari/${topic.slug}`}>Tema {topic.number} · {topic.title}</Link>
            <span>{topic.summary}</span>
            <Knowledge value={marks[key] ?? 0} onChange={(level) => setMark(key, level)} />
          </li>;
        })}
      </ul>
    </div>)}
    {!blocks.length && <p className="muted">Cap tema no coincideix amb la cerca.</p>}
  </section>;
}

export function GciTopic() {
  const { slug = "" } = useParams();
  const topic = topicBySlug(slug);
  const block = blockForTopic(slug);
  const { marks, setMark } = useMarks();
  if (!topic || !block) return <NotFound />;
  const key = `topic:${topic.slug}`;
  const sources = sourcesForTopic(topic);
  return <section className="aws gci aws-page gci-topic">
    <p className="aws-cat">Bloc {block.number} · Tema {topic.number}</p>
    <h1>{topic.title}</h1>
    <p className="lead">{topic.summary}</p>
    <p><Knowledge value={marks[key] ?? 0} onChange={(level) => setMark(key, level)} /></p>
    <h2>Què has d'estudiar</h2>
    <ul className="gci-subtopics">{topic.subtopics.map((subtopic) => <li key={subtopic}>{subtopic}</li>)}</ul>
    <h2>Fonts per preparar-lo</h2>
    <ul className="gci-links">{sources.map((source) => <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}<span>{source.official ? "Font oficial" : source.kind}</span></a></li>)}</ul>
    <div className="tfm-tutor-block">
      <h2>Pregunta i aprofundeix</h2>
      <TutorChat mode="gci" service={`Bloc ${block.number} · Tema ${topic.number} · ${topic.title}`} concept={`${topic.summary}\n${topic.subtopics.join("; ")}`} autoStart placeholder={`Pregunta sobre ${topic.title}…`} />
    </div>
    <p className="quiz-cta-wrap"><Link to={`/gci/preguntes?ordre=tema&tema=${topic.slug}`} className="quiz-cta">Preguntes oficials d'aquest tema</Link> <Link to={`/gci/quiz?tema=${encodeURIComponent(`Bloc ${block.number} · Tema ${topic.number} · ${topic.title}`)}`} className="quiz-cta">Genera un quiz nou</Link></p>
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
