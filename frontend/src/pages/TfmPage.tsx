import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { api } from "../api";
import { RichText } from "../components/RichText";
import { MentionedFigures, SectionFigures } from "../tfm/Figures";
import { TfmLogo } from "../components/TfmLogo";
import { useGlossary } from "../glossary/store";
import { useStudyDocuments } from "../study/documents";
import { TutorChat } from "../components/TutorChat";
import {
  ARCHITECTURES,
  CHAPTERS,
  CONCEPTS,
  DECISIONS,
  META,
  architectureBySlug,
  childrenOf,
  conceptBySlug,
  relatedSections,
  sectionBySlug,
} from "../tfm/content";

const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const LEVEL_NAMES = ["", "No en tinc idea", "Poc", "Prou bé", "El domino"];

const ICONS = {
  chapters: "M5 4h14v16H5zM9 4v16M12 8h4M12 12h4M12 16h3",
  concepts: "M12 3a7 7 0 00-4 12.7V20h8v-4.3A7 7 0 0012 3zM9 17h6",
  architecture: "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5",
  quiz: "M12 3a9 9 0 100 18 9 9 0 000-18zM9.6 9.6a2.4 2.4 0 114.2 1.6c-.8.8-1.8 1.2-1.8 2.4M12 17v.01",
  documents: "M4 6h6l2 2h8v11H4zM12 10.5v6M9 13.5h6",
  drawer: "M4 5h16v14H4zM4 13h5l1 2h4l1-2h5",
  glossary: "M5 4h14v16H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12M9.2 13L12 6.5l2.8 6.5M10.2 10.8h3.6",
  decisions: "M12 21v-7M12 14L5 8M12 14l7-6M5 12V8h4M15 8h4v4",
  memory: "M12 16V5M7.5 9.5L12 5l4.5 4.5M4 15v5h16v-5",
  review: "M3 5h8v14H3zM13 5h8v14h-8zM15 9h4M15 12h4M5 9h4M5 12h4M5 15h3",
};

function HomeTile({ to, icon, title, text, count }: { to: string; icon: keyof typeof ICONS; title: string; text: string; count?: number }) {
  return (
    <Link to={to} className={`tile tile-${icon}`}>
      <span className="tile-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ICONS[icon]} /></svg></span>
      <span className="tile-text"><strong>{title}</strong><span>{text}</span></span>
      {count !== undefined && <span className="tile-count">{count}</span>}
    </Link>
  );
}

function useMarks() {
  const [marks, setMarks] = useState<Record<string, number>>({});
  useEffect(() => void api.tfmMarks().then(setMarks).catch(() => undefined), []);
  function setMark(key: string, level: number) {
    const before = marks;
    setMarks((current) => {
      const next = { ...current };
      if (level) next[key] = level;
      else delete next[key];
      return next;
    });
    api.setTfmMark(key, level).catch(() => setMarks(before));
  }
  return { marks, setMark };
}

function Knowledge({ value, onChange }: { value: number; onChange: (level: number) => void }) {
  return (
    <span className="know" role="group" aria-label="Nivell de coneixement">
      {[1, 2, 3, 4].map((level) => (
        <button key={level} type="button" className={`know-dot lv-${level}${value === level ? " on" : ""}`} title={LEVEL_NAMES[level]} aria-label={LEVEL_NAMES[level]} aria-pressed={value === level} onClick={() => onChange(value === level ? 0 : level)} />
      ))}
    </span>
  );
}

export function TfmHome() {
  const glossary = useGlossary("tfm");
  const documents = useStudyDocuments("tfm");
  const when = (iso: string) => new Date(iso).toLocaleString("ca-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <section className="aws tfm aws-home">
      <div className="tfm-hero">
        <TfmLogo />
        <h1>Arseligendi</h1>
        <p>Estudia la memòria, entén cada decisió i assaja la defensa.</p>
        <small>Memòria desada el {when(META.source_updated_at)} · publicada a la web el {when(META.imported_at)} · <Link to="/tfm/memoria">Puja una versió nova</Link></small>
      </div>
      <nav className="aws-tiles" aria-label="Seccions del TFM">
        <HomeTile to="/tfm/capitols" icon="chapters" title="Capítols" text="La memòria completa, apartat per apartat" count={CHAPTERS.length} />
        <HomeTile to="/tfm/conceptes" icon="concepts" title="Conceptes" text="P1, P2, models, mètriques i resultats" count={CONCEPTS.length} />
        <HomeTile to="/tfm/arquitectura" icon="architecture" title="Arquitectura" text="Flux experimental i plataforma AWS" count={ARCHITECTURES.length} />
        <HomeTile to="/tfm/quiz" icon="quiz" title="Quiz" text="Preguntes noves per preparar la defensa" />
        <HomeTile to="/tfm/documents" icon="documents" title="Els meus documents" text="Mira els que hi ha, afegeix-ne o treu-ne" count={documents?.length} />
        <HomeTile to="/tfm/calaix" icon="drawer" title="Calaix de sastre" text="Les respostes del tutor que has desat" />
        <HomeTile to="/tfm/glossari" icon="glossary" title="Glossari" text="Els termes del treball, amb una explicació breu" count={glossary?.length} />
        <HomeTile to="/tfm/decisions" icon="decisions" title="Decisions" text="El perquè de tot, en 3 o 4 línies" count={DECISIONS.reduce((sum, group) => sum + group.items.length, 0)} />
        <HomeTile to="/tfm/repas" icon="review" title="Repàs general" text="Tota la memòria i l'assistent al costat: selecciona i pregunta" />
        <HomeTile to="/tfm/memoria" icon="memory" title="Memòria" text="Puja el document nou i tot s'hi adapta" />
      </nav>
    </section>
  );
}

export function TfmChapters() {
  const [query, setQuery] = useState("");
  const { marks, setMark } = useMarks();
  const words = norm(query.trim());
  const chapters = useMemo(() => CHAPTERS.filter((chapter) => !words || norm(`${chapter.title} ${chapter.text} ${childrenOf(chapter.slug).map((s) => s.text).join(" ")}`).includes(words)), [words]);
  return (
    <section className="aws tfm">
      <h1>Capítols</h1>
      <p className="lead">Tot el contingut de la memòria importada, amb el mateix ordre del document.</p>
      <input type="search" className="aws-search" placeholder="Cerca dins la memòria…" aria-label="Cerca dins la memòria" value={query} onChange={(event) => setQuery(event.target.value)} />
      <ul className="mini-cards tfm-chapters">
        {chapters.map((chapter) => {
          const key = `section:${chapter.slug}`;
          const children = childrenOf(chapter.slug);
          return (
            <li key={chapter.slug} className={`mini-card lv-${marks[key] ?? 0}`}>
              <Link to={`/tfm/capitols/${chapter.slug}`}>{chapter.title}</Link>
              <span>{children.length ? `${children.length} apartats` : chapter.text.slice(0, 150)}</span>
              <Knowledge value={marks[key] ?? 0} onChange={(level) => setMark(key, level)} />
            </li>
          );
        })}
      </ul>
      {chapters.length === 0 && <p className="muted">Cap capítol no coincideix amb la cerca.</p>}
    </section>
  );
}

export function TfmChapter() {
  const { slug = "" } = useParams();
  const chapter = sectionBySlug(slug);
  const { hash } = useLocation();
  // Des de «Decisions» s'arriba a un apartat concret del capítol (#slug de l'apartat).
  // Les figures de sobre el desplacen quan es carreguen: s'hi torna fins que l'usuari toca la pàgina.
  useEffect(() => {
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) return;
    const go = () => target.scrollIntoView();
    const touched = ["wheel", "touchstart", "pointerdown", "keydown"];
    const stop = () => {
      document.removeEventListener("load", go, true);
      touched.forEach((name) => document.removeEventListener(name, stop, true));
    };
    go();
    document.addEventListener("load", go, true);
    touched.forEach((name) => document.addEventListener(name, stop, true));
    return stop;
  }, [slug, hash]);
  const { marks, setMark } = useMarks();
  if (!chapter) return <NotFound />;
  const sections = childrenOf(chapter.slug);
  const key = `section:${chapter.slug}`;
  return (
    <section className="aws tfm aws-page tfm-document">
      <h1>{chapter.title}</h1>
      <p><Knowledge value={marks[key] ?? 0} onChange={(level) => setMark(key, level)} /></p>
      {chapter.text && <RichText text={chapter.text} />}
      <SectionFigures section={chapter.slug} />
      {sections.map((section) => (
        <article key={section.slug} id={section.slug} className="tfm-section">
          <h2>{section.title}</h2>
          <RichText text={section.text} />
          <SectionFigures section={section.slug} />
        </article>
      ))}
      <div className="tfm-tutor-block">
        <h2>Assaja aquest capítol</h2>
        <TutorChat mode="tfm" extras={(answer) => <MentionedFigures text={answer} />} service={chapter.title} concept={[chapter.text, ...sections.map((section) => `${section.title}: ${section.text}`)].join("\n\n").slice(0, 900)} placeholder="Pregunta sobre aquest capítol…" />
      </div>
    </section>
  );
}

export function TfmConcepts() {
  const [query, setQuery] = useState("");
  const { marks, setMark } = useMarks();
  const q = norm(query.trim());
  const categories = [...new Set(CONCEPTS.map((concept) => concept.category))];
  return (
    <section className="aws tfm">
      <h1>Conceptes</h1>
      <p className="lead">Els conceptes que has de poder explicar i defensar sense dubtar.</p>
      <input type="search" className="aws-search" placeholder="Cerca un model, una mètrica o un servei…" value={query} onChange={(event) => setQuery(event.target.value)} />
      {categories.map((category) => {
        const concepts = CONCEPTS.filter((concept) => concept.category === category && (!q || norm(`${concept.name} ${concept.tagline}`).includes(q)));
        if (!concepts.length) return null;
        return (
          <div key={category} className="aws-group">
            <h2>{category}</h2>
            <ul className="mini-cards">
              {concepts.map((concept) => {
                const key = `concept:${concept.slug}`;
                return (
                  <li key={concept.slug} className={`mini-card lv-${marks[key] ?? 0}`}>
                    <Link to={`/tfm/conceptes/${concept.slug}`}>{concept.name}</Link>
                    <span>{concept.tagline}</span>
                    <Knowledge value={marks[key] ?? 0} onChange={(level) => setMark(key, level)} />
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

export function TfmConcept() {
  const { slug = "" } = useParams();
  const concept = conceptBySlug(slug);
  const { marks, setMark } = useMarks();
  if (!concept) return <NotFound />;
  const related = relatedSections(concept.query);
  const key = `concept:${concept.slug}`;
  return (
    <section className="aws tfm aws-page">
      <p className="aws-cat">{concept.category}</p>
      <h1>{concept.name}</h1>
      <p className="lead">{concept.tagline}</p>
      <p><Knowledge value={marks[key] ?? 0} onChange={(level) => setMark(key, level)} /></p>
      <h2>A la memòria</h2>
      <div className="tfm-evidence">
        {related.map((section, index) => (
          <details key={section.slug} open={index === 0}>
            <summary>{section.title}</summary>
            <RichText text={section.text} />
          </details>
        ))}
      </div>
      <div className="tfm-tutor-block">
        <h2>Pregunta i aprofundeix</h2>
        <TutorChat mode="tfm" service={concept.name} concept={concept.query} autoStart placeholder={`Pregunta sobre ${concept.name}…`} />
      </div>
      <p className="quiz-cta-wrap"><Link to={`/tfm/quiz?tema=${encodeURIComponent(concept.name)}`} className="quiz-cta">Quiz de {concept.name}</Link></p>
    </section>
  );
}

export function TfmArchitectures() {
  return (
    <section className="aws tfm">
      <h1>Arquitectura</h1>
      <ul className="aws-list">
        {ARCHITECTURES.map((architecture) => (
          <li key={architecture.slug}><Link to={`/tfm/arquitectura/${architecture.slug}`}><strong>{architecture.name}</strong><span>{architecture.tagline}</span></Link></li>
        ))}
      </ul>
    </section>
  );
}

export function TfmArchitecture() {
  const { slug = "" } = useParams();
  const architecture = architectureBySlug(slug);
  const { marks, setMark } = useMarks();
  if (!architecture) return <NotFound />;
  const key = `arch:${architecture.slug}`;
  const related = relatedSections(architecture.query, 4);
  return (
    <section className="aws tfm aws-page">
      <h1>{architecture.name}</h1>
      <p className="lead">{architecture.tagline}</p>
      <p><Knowledge value={marks[key] ?? 0} onChange={(level) => setMark(key, level)} /></p>
      <h2>Recorregut</h2>
      <ol className="aws-flow">{architecture.flow.map((step) => <li key={step}>{step}</li>)}</ol>
      <h2>Justificació a la memòria</h2>
      <div className="tfm-evidence">{related.map((section) => <details key={section.slug}><summary>{section.title}</summary><RichText text={section.text} /></details>)}</div>
      <div className="tfm-tutor-block">
        <h2>Decisions i alternatives</h2>
        <TutorChat mode="tfm" service={architecture.name} concept={architecture.query} autoStart placeholder="Pregunta per què s'ha dissenyat així…" />
      </div>
    </section>
  );
}

function NotFound() {
  return <section className="aws tfm"><p className="muted">No hi ha aquesta pàgina.</p></section>;
}
