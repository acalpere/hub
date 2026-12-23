import { useState } from "react";
import { Link } from "react-router";
import { sectionBySlug } from "../tfm/content";
import { DECISIONS, type Decision } from "../tfm/decisions";

const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function Source({ decision }: { decision: Decision }) {
  const section = sectionBySlug(decision.section);
  if (!section) return null;
  const to = section.parent ? `/tfm/capitols/${section.parent}#${section.slug}` : `/tfm/capitols/${section.slug}`;
  return (
    <p className="decision-src">
      {decision.extra && "Aquest motiu no és a la memòria: comprova que és el teu. "}
      <Link to={to}>{section.title}</Link>
    </p>
  );
}

/** Totes les decisions del TFM en forma de «per què…?», amb la resposta plegada per poder assajar la defensa. */
export function TfmDecisions() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const words = norm(query).split(/\s+/).filter(Boolean);
  const matches = ({ q, a }: Decision) => { const text = norm(`${q} ${a}`); return words.every((word) => text.includes(word)); };
  const groups = DECISIONS.map((group) => ({ ...group, items: group.items.filter(matches) })).filter((group) => group.items.length);
  return (
    <section className="aws tfm tfm-decisions">
      <h1>Decisions</h1>
      <p className="lead">Per què has fet cada cosa, tal com t'ho pot preguntar el tribunal. Pensa la resposta i obre-la per comprovar-la.</p>
      <input type="search" className="aws-search" placeholder="Cerca una decisió…" aria-label="Cerca una decisió" value={query} onChange={(event) => setQuery(event.target.value)} />
      <button type="button" className="quiz-cta" aria-pressed={open} onClick={() => setOpen(!open)}>{open ? "Amaga les respostes" : "Mostra totes les respostes"}</button>
      {groups.map((group) => (
        <div key={group.title} className="aws-group">
          <h2>{group.title}</h2>
          {group.items.map((decision) => (
            // La clau canvia amb el botó perquè totes les respostes s'obrin o es tanquin alhora.
            <details key={`${decision.q}${open}`} className="decision" open={open}>
              <summary>{decision.q}</summary>
              <p>{decision.a}</p>
              <Source decision={decision} />
            </details>
          ))}
        </div>
      ))}
      {groups.length === 0 && <p className="muted">Cap decisió no coincideix amb la cerca. Ho pots preguntar a l'assistent amb el botó «?».</p>}
    </section>
  );
}
