import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api, type StudyArea, type StudyDocument, type StudySource } from "../api";
import { GLOSSARIES } from "../glossary/store";
import { ACCEPT, readDocument } from "../study/readDocument";
import { ErrorMessage } from "./ErrorMessage";

const nameOf = (area: string) => GLOSSARIES[area as keyof typeof GLOSSARIES] ?? area;
const pagesOf = (chars: number) => { const n = Math.max(1, Math.round(chars / 2500)); return n === 1 ? "1 pàgina" : `unes ${n} pàgines`; };
const dayOf = (iso: string) => new Date(iso).toLocaleDateString("ca-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "numeric", year: "numeric" });

/** Documentació que té en compte l'assistent de cada aprenentatge: es veu, s'apaga, s'afegeix i es treu. */
export function StudyDocuments() {
  const [areas, setAreas] = useState<StudyArea[]>([]);
  const [error, setError] = useState("");
  const load = () => api.studyDocuments().then(setAreas, (e: Error) => setError(e.message));
  useEffect(() => void load(), []);
  return (
    <section className="study-docs">
      <h2>Documentació de cada aprenentatge</h2>
      <p className="lead">El que l'assistent té en compte a cada app. El que hi afegeixis o en treguis val de seguida, també per al quiz i el glossari.</p>
      <ErrorMessage message={error} />
      {areas.map((area) => <Area key={area.area} area={area} reload={load} />)}
    </section>
  );
}

function Area({ area, reload }: { area: StudyArea; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const count = area.documents.filter((d) => d.enabled).length + area.sources.filter((s) => s.enabled).length;

  async function run(label: string, work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(label);
    setError("");
    try { await work(); } catch (reason) { setError((reason as Error).message); }
    await reload();
    setBusy("");
  }
  const add = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length) void run("Llegint…", async () => {
      const failed: string[] = [];
      for (const file of files) { // un fitxer dolent no atura els altres
        setBusy(`Afegint «${file.name}»…`);
        try { await api.addStudyDocument(area.area, file.name, await readDocument(file)); } catch (reason) { failed.push((reason as Error).message); }
      }
      if (failed.length) throw new Error(failed.join(" "));
    });
  };
  const remove = (doc: StudyDocument) => {
    if (confirm(`Treure «${doc.filename}»? L'assistent ja no el tindrà en compte.`)) void run("Traient…", () => api.removeStudyDocument(doc.id));
  };

  return (
    <details className="study-area">
      <summary>{nameOf(area.area)} <span className="muted">{count === 1 ? "1 font" : `${count} fonts`}</span></summary>
      <ul className="study-list">
        {area.documents.map((doc) => (
          <li key={doc.id} className={doc.enabled ? "" : "off"}>
            <input type="checkbox" checked={doc.enabled} disabled={!!busy} aria-label={`Té en compte ${doc.filename}`} onChange={() => void run("Desant…", () => api.setStudyDocument(doc.id, !doc.enabled))} />
            <span className="study-name"><strong>{doc.filename}</strong><span className="muted">{pagesOf(doc.chars)} · afegit el {dayOf(doc.created_at)}</span></span>
            <button type="button" className="link danger" disabled={!!busy} onClick={() => remove(doc)}>Treu</button>
          </li>
        ))}
        {area.sources.map((source) => <Source key={source.key} source={source} busy={!!busy} toggle={() => void run("Desant…", () => api.setStudySource(area.area, source.key, !source.enabled))} />)}
      </ul>
      {area.sources.some((s) => /^https?:/.test(s.url)) && <p className="muted small">Dels enllaços, l'assistent només en sap el títol i l'adreça. Si vols que en llegeixi el contingut, afegeix-ne el PDF.</p>}
      <div className={`mem-drop${over ? " over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <input ref={input} type="file" accept={ACCEPT} multiple hidden aria-label={`Documents per a ${nameOf(area.area)}`} onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        <button type="button" className="quiz-cta" disabled={!!busy} onClick={() => input.current?.click()}>Afegeix documents</button>
        <span className="muted" role="status">{busy || "PDF, Word, LibreOffice o text; o arrossega'ls aquí"}</span>
      </div>
      <ErrorMessage message={error} />
    </details>
  );
}

function Source({ source, busy, toggle }: { source: StudySource; busy: boolean; toggle: () => void }) {
  return (
    <li className={source.enabled ? "" : "off"}>
      <input type="checkbox" checked={source.enabled} disabled={busy || source.fixed} title={source.fixed ? "Tota l'app en surt: no es pot treure" : undefined} aria-label={`Té en compte ${source.title}`} onChange={toggle} />
      <span className="study-name">
        <strong>{/^https?:/.test(source.url) ? <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> : source.title}</strong>
        <span className="muted">{source.detail}</span>
      </span>
      {source.key === "memoria" && <Link to={source.url} className="link">Canvia-la</Link>}
    </li>
  );
}
