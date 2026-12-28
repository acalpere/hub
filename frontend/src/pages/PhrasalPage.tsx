import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import type { PhrasalVerb } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { CenterSpinner } from "../components/LoadingSpinner";
import { PhrasalLogo } from "../components/PhrasalLogo";
import { useAssistContext } from "../gci/assistContext";
import { useGlossary } from "../glossary/store";
import { useStudyDocuments } from "../study/documents";
import { AccentPicker, Example, Listen } from "../phrasal/Listen";
import { GROUPS, STATE_NAMES, TYPE_NOTES, plainExample, sessionFor, stateOf, today, type VerbState } from "../phrasal/logic";
import { addVerb, placeVerb, removeVerb, useAccent, usePhrasalVerbs, type Accent } from "../phrasal/store";

const ICONS = {
  practice: "M4 7v10M7 5v14M17 5v14M20 7v10M7 12h10",
  sort: "M4 6h9M4 12h9M4 18h9M16 6l1.500 1.500L21 4M16 12l1.500 1.500L21 10M16 18l1.500 1.500L21 16",
  topics: "M5 4h14v16H5zM9 4v16M12 8h4M12 12h4M12 16h3",
  particles: "M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5",
  place: "M12 21c4-4.500 6.500-7.700 6.500-11a6.500 6.500 0 10-13 0c0 3.300 2.500 6.500 6.500 11zM12 7.700a2.300 2.300 0 100 4.600 2.300 2.300 0 000-4.600z",
  talk: "M4 5h16v11h-8l-4 4v-4H4zM8 9h8M8 12h5",
  documents: "M4 6h6l2 2h8v11H4zM12 10.5v6M9 13.5h6",
  drawer: "M4 5h16v14H4zM4 13h5l1 2h4l1-2h5",
  glossary: "M5 4h14v16H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12M9.2 13L12 6.5l2.8 6.5M10.2 10.8h3.6",
};

export function HomeTile({ to, icon, title, text, count }: { to: string; icon: keyof typeof ICONS; title: string; text: string; count?: number }) {
  return <Link to={to} className={`tile tile-${icon}`}>
    <span className="tile-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ICONS[icon]} /></svg></span>
    <span className="tile-text"><strong>{title}</strong><span>{text}</span></span>
    {count !== undefined && <span className="tile-count">{count}</span>}
  </Link>;
}

const countOf = (verbs: PhrasalVerb[], state: VerbState) => verbs.filter((v) => stateOf(v) === state).length;

function Progress({ verbs }: { verbs: PhrasalVerb[] }) {
  const known = countOf(verbs, "sabut"), learning = countOf(verbs, "aprenent"), total = verbs.length || 1;
  return <div className="gci-progress">
    <div className="gci-progress-bar" aria-hidden="true">
      <span className="mastered" style={{ width: `${(known / total) * 100}%` }} />
      <span className="studied" style={{ width: `${(learning / total) * 100}%` }} />
    </div>
    <span className="gci-progress-text">En saps {known} de {verbs.length} · {learning} els estàs aprenent</span>
  </div>;
}

export function PhrasalHome() {
  const { verbs, error } = usePhrasalVerbs();
  const glossary = useGlossary("phrasal");
  const documents = useStudyDocuments("phrasal");
  const count = (n: number) => (verbs ? n : undefined);
  const all = verbs ?? [];
  return <section className="aws gci phrasal aws-home">
    <div className="gci-hero">
      <PhrasalLogo />
      <h1>Phrasal verbs</h1>
      <p>Deu minuts al dia: els que toca repassar i cinc de nous, amb veu o sense.</p>
      {verbs && <Progress verbs={verbs} />}
    </div>
    <ErrorMessage message={error} />
    <nav className="aws-tiles" aria-label="Seccions de phrasal verbs">
      <HomeTile to="/phrasal/practicar" icon="practice" title="Practicar" text="Targetes, buits, en veu alta i d'escoltar" count={count(sessionFor(all, today()).length)} />
      <HomeTile to="/phrasal/tria" icon="sort" title="Quins em sé?" text="Tria ràpida: els que ja saps no et faran perdre temps" count={count(countOf(all, "nou"))} />
      <HomeTile to="/phrasal/llista" icon="topics" title="Llista" text="Tots, amb exemples i com els portes" count={count(all.length)} />
      <HomeTile to="/phrasal/particules" icon="particles" title="Partícules" text="Què hi aporten up, out, off, down…" />
      <HomeTile to="/phrasal/conversa" icon="talk" title="Conversa" text="Parla en anglès i, al final, et corregeixo" />
      <HomeTile to="/phrasal/documents" icon="documents" title="Els meus documents" text="Mira els que hi ha, afegeix-ne o treu-ne" count={documents?.length} />
      <HomeTile to="/phrasal/calaix" icon="drawer" title="Calaix de sastre" text="Les respostes i correccions que has desat" />
      <HomeTile to="/phrasal/glossari" icon="glossary" title="Glossari" text="Separable, partícula, registre… en una frase" count={glossary?.length} />
    </nav>
  </section>;
}

/** Tria ràpida: un toc per verb. L'últim es pot desfer. */
export function PhrasalSort() {
  const { verbs, error } = usePhrasalVerbs();
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const [last, setLast] = useState<string | null>(null);
  const [again, setAgain] = useState<string | null>(null); // verb que es torna a respondre
  const left = verbs?.filter((v) => !v.card) ?? [];
  const verb = verbs?.find((v) => v.key === again) ?? left[0];
  useAssistContext(verb ? { service: verb.verb, concept: `${verb.verb}: ${verb.meaning}`, label: verb.verb } : null);
  async function answer(value: "no" | "sona" | "si") {
    if (!verb || busy) return;
    setBusy(true);
    setFailed("");
    try {
      await placeVerb(verb.key, value);
      setLast(verb.key);
      setAgain(null);
      setShown(false);
    } catch (reason) { setFailed((reason as Error).message); } finally { setBusy(false); }
  }
  return <section className="aws gci phrasal">
    <h1>Quins em sé?</h1>
    <ErrorMessage message={error || failed} />
    {!verbs && !error && <CenterSpinner />}
    {verbs && verb && <>
      <p className="lead">{left.length ? `En queden ${left.length}. Pots parar quan vulguis i continuar un altre dia.` : "Canvia la resposta de l'últim."}</p>
      <div className="pv-card" key={verb.key}>
        <p className="pv-ask" lang="en">{verb.verb}</p>
        {shown && <><p>{verb.meaning}</p><Example example={verb.examples[0]!} /></>}
        <div className="pv-actions">
          <button type="button" className="ghost" disabled={busy} onClick={() => void answer("no")}>No el sé</button>
          <button type="button" className="ghost" disabled={busy} onClick={() => void answer("sona")}>Em sona</button>
          <button type="button" disabled={busy} onClick={() => void answer("si")}>Me'l sé</button>
          {!shown && <button type="button" className="link" onClick={() => setShown(true)}>Què vol dir?</button>}
        </div>
      </div>
    </>}
    {verbs && !verb && <p className="lead">Ja els has mirat tots. Els que no saps aniran sortint a <Link to="/phrasal/practicar">Practicar</Link>, cinc cada dia.</p>}
    {last && !again && <p><button type="button" className="link" onClick={() => { setAgain(last); setLast(null); setShown(false); }}>Desfés l'últim ({verbs?.find((v) => v.key === last)?.verb})</button></p>}
    {verbs && <Progress verbs={verbs} />}
  </section>;
}

function VerbRow({ verb, accent, onError, startOpen = false }: { verb: PhrasalVerb; accent: Accent; onError: (message: string) => void; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  useEffect(() => { if (startOpen) setOpen(true); }, [startOpen]);
  const state = stateOf(verb);
  const run = (work: Promise<unknown>) => { onError(""); work.catch((reason: Error) => onError(reason.message)); };
  return <li className="pv-row">
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary><strong lang="en">{verb.verb}</strong><span>{verb.meaning}</span><small className={`pv-state ${state}`}>{STATE_NAMES[state]}</small></summary>
      {open && <div className="pv-detail">
        <p className="muted small">{TYPE_NOTES[verb.type]}</p>
        {verb.examples.map((example) => <Example key={example.en} example={example} />)}
        <div className="pv-actions">
          <Listen accent={accent} text={`${verb.verb}. ${verb.examples.map((e) => plainExample(e.en)).join(" ")}`} />
          {state !== "sabut" && <button type="button" className="ghost" onClick={() => run(placeVerb(verb.key, "si"))}>Me'l sé</button>}
          {state !== "aprenent" && <button type="button" className="ghost" onClick={() => run(placeVerb(verb.key, "no"))}>Encara no me'l sé</button>}
          {verb.own && <button type="button" className="link danger" onClick={() => { if (confirm(`Treure «${verb.verb}» de la llista?`)) run(removeVerb(verb.key)); }}>Treu-lo</button>}
        </div>
      </div>}
    </details>
  </li>;
}

const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function PhrasalList() {
  const { verbs, error } = usePhrasalVerbs();
  const [accent, setAccent] = useAccent();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<VerbState | "tots" | "meus">("tots");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const [added, setAdded] = useState("");
  const shown = useMemo(() => {
    const q = norm(query.trim());
    return (verbs ?? [])
      .filter((v) => (filter === "tots" || (filter === "meus" ? v.own : stateOf(v) === filter)) && norm(`${v.verb} ${v.meaning}`).includes(q))
      .sort((a, b) => Number(b.key === added) - Number(a.key === added) || a.verb.localeCompare(b.verb, "en"));
  }, [verbs, query, filter, added]);
  async function add(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setFailed("");
    try {
      const verb = await addVerb(text);
      setAdded(verb.key);
      setText("");
      setQuery("");
      setFilter("tots");
    } catch (reason) { setFailed((reason as Error).message); } finally { setBusy(false); }
  }
  const filters = [["tots", "Tots"], ["nou", "Per mirar"], ["aprenent", "Aprenent"], ["sabut", "Me'ls sé"], ["meus", "Afegits per mi"]] as const;
  return <section className="aws gci phrasal">
    <h1>Llista</h1>
    <form className="pv-add" onSubmit={(event) => void add(event)}>
      <input value={text} maxLength={40} placeholder="Afegeix-ne un en anglès: drop by" aria-label="Phrasal verb nou" autoCapitalize="off" spellCheck={false} onChange={(event) => setText(event.target.value)} />
      <button type="submit" disabled={busy || !text.trim()}>{busy ? "Preparant la fitxa…" : "Afegeix"}</button>
    </form>
    <ErrorMessage message={error || failed} />
    <input type="search" className="aws-search" placeholder="Cerca en anglès o en català…" aria-label="Cerca un verb" value={query} onChange={(event) => setQuery(event.target.value)} />
    <div className="pv-filters">
      <div role="group" aria-label="Quins verbs">{filters.map(([key, name]) => <button key={key} type="button" className="ghost" aria-pressed={filter === key} onClick={() => setFilter(key)}>{name}</button>)}</div>
      <AccentPicker value={accent} onChange={setAccent} />
    </div>
    {!verbs && !error && <CenterSpinner />}
    {verbs && !shown.length && <p className="muted">No n'hi ha cap.</p>}
    <ul className="pv-list">{shown.map((verb) => <VerbRow key={verb.key} verb={verb} accent={accent} onError={setFailed} startOpen={verb.key === added} />)}</ul>
  </section>;
}

export function PhrasalParticles() {
  const { verbs, error } = usePhrasalVerbs();
  const [accent, setAccent] = useAccent();
  const [failed, setFailed] = useState("");
  return <section className="aws gci phrasal">
    <h1>Partícules</h1>
    <p className="lead">La partícula dona una pista del significat. No és una regla fixa, però ajuda a recordar.</p>
    <ErrorMessage message={error || failed} />
    <AccentPicker value={accent} onChange={setAccent} />
    {!verbs && !error && <CenterSpinner />}
    {verbs && GROUPS.map((group) => {
      const mine = verbs.filter((v) => v.group === group.key);
      return <details key={group.key} className="pv-group">
        <summary><h2 lang={group.key === "altres" ? undefined : "en"}>{group.name}</h2><span className="tile-count">{mine.length}</span></summary>
        <p>{group.note}</p>
        <ul className="pv-list">{mine.map((verb) => <VerbRow key={verb.key} verb={verb} accent={accent} onError={setFailed} />)}</ul>
      </details>;
    })}
  </section>;
}
