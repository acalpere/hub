import { useMemo, useState, type FormEvent } from "react";
import type { GlossaryTerm } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { CenterSpinner } from "../components/LoadingSpinner";
import { addTerm, byLetter, findTerm, MAX_TERM, removeTerm, searchTerms, setMeaning, useGlossary, type GlossarySection } from "../glossary/store";

function Entry({ item, section, onRemove, onError }: { item: GlossaryTerm; section: GlossarySection; onRemove: () => void; onError: (message: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(meaning: string) {
    setBusy(true);
    onError("");
    try {
      await setMeaning(section, item, meaning);
      setDraft(null);
    } catch (reason) {
      onError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <li className="gloss-row">
      <strong className="gloss-term">{item.term}</strong>
      {draft === null
        ? <span className="gloss-meaning">{busy ? "Escrivint l'explicació…" : item.meaning || <em>Encara sense explicació.</em>}</span>
        : <form className="gloss-edit" onSubmit={(event) => { event.preventDefault(); void save(draft); }}>
          <textarea autoFocus rows={2} maxLength={600} value={draft} aria-label={`Explicació de «${item.term}»`} placeholder="Si ho deixes buit, l'escric jo." onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => event.key === "Escape" && setDraft(null)} />
          <button type="submit" disabled={busy}>{busy ? "Desant…" : "Desa"}</button>
          <button type="button" className="ghost" onClick={() => setDraft(null)}>Deixa-ho</button>
        </form>}
      {draft === null && <span className="gloss-tools">
        {!item.meaning && <button type="button" className="gloss-act" disabled={busy} onClick={() => void save("")}>Explica'l</button>}
        <button type="button" className="gloss-act" disabled={busy} aria-label={`Edita «${item.term}»`} onClick={() => setDraft(item.meaning)}>Edita</button>
        <button type="button" className="gloss-act out" disabled={busy} aria-label={`Treu «${item.term}» del glossari`} onClick={onRemove}>Treu</button>
      </span>}
    </li>
  );
}

/** Glossari d'una app d'estudi: termes per ordre alfabètic, amb una explicació molt breu. */
export function GlossaryPage({ section }: { section: GlossarySection }) {
  const terms = useGlossary(section);
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [meaning, setNewMeaning] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState<GlossaryTerm | null>(null);
  const known = findTerm(terms ?? [], term);
  const groups = useMemo(() => byLetter(searchTerms(terms ?? [], query)), [terms, query]);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try { await work(); return true; } catch (reason) { setError((reason as Error).message); return false; } finally { setBusy(false); }
  }
  async function add(event: FormEvent) {
    event.preventDefault();
    if (!term.trim() || known) return;
    if (await run(() => addTerm(section, term, { meaning }))) { setTerm(""); setNewMeaning(""); setQuery(""); setRemoved(null); }
  }

  return (
    <section className={`aws ${section} gloss`}>
      <h1>Glossari</h1>
      <p className="lead">Termes i sigles amb una explicació molt breu. En pots afegir seleccionant una paraula a qualsevol pàgina i prement <b>Al glossari</b>.</p>
      <form className="gloss-new" onSubmit={(event) => void add(event)}>
        <input value={term} maxLength={MAX_TERM} placeholder="Terme nou" aria-label="Terme nou" onChange={(event) => setTerm(event.target.value)} />
        <input value={meaning} maxLength={600} placeholder="Explicació (si la deixes buida, l'escric jo)" aria-label="Explicació" onChange={(event) => setNewMeaning(event.target.value)} />
        <button type="submit" disabled={busy || !term.trim() || Boolean(known)}>{busy ? "Afegint…" : "Afegeix"}</button>
        {known && <p className="gloss-warn" role="status">«{known.term}» ja és al glossari{known.meaning ? `: ${known.meaning}` : "."}</p>}
      </form>
      <ErrorMessage message={error} />
      <input type="search" className="aws-search" placeholder="Cerca al glossari…" aria-label="Cerca al glossari" value={query} onChange={(event) => setQuery(event.target.value)} />
      {removed && <p className="gloss-undo" role="status">Has tret «{removed.term}». <button type="button" className="link" disabled={busy} onClick={() => void run(() => addTerm(section, removed.term, { meaning: removed.meaning })).then((ok) => ok && setRemoved(null))}>Desfés</button></p>}
      {!terms && !error && <CenterSpinner />}
      {terms && groups.length === 0 && <p className="muted">{query ? "Cap terme no coincideix amb la cerca." : "El glossari és buit."}</p>}
      {groups.map(([letter, list]) => (
        <section key={letter} className="gloss-group" aria-label={letter}>
          <h2>{letter}</h2>
          <ul>
            {list.map((item) => <Entry key={item.term} item={item} section={section} onError={setError}
              onRemove={() => void run(() => removeTerm(section, item)).then((ok) => ok && setRemoved(item))} />)}
          </ul>
        </section>
      ))}
    </section>
  );
}
