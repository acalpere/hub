import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api, type StudyArea, type StudyDocument, type StudySource } from "../api";
import { GLOSSARIES } from "../glossary/store";
import { documentTopic } from "../study/documents";
import { fromDrop, fromInput, sortOut, type Picked } from "../study/pickFiles";
import { ACCEPT, readDocument } from "../study/readDocument";
import { ConfirmDialog } from "./ConfirmDialog";
import { ErrorMessage } from "./ErrorMessage";

const nameOf = (area: string) => GLOSSARIES[area as keyof typeof GLOSSARIES] ?? area;
const pagesOf = (chars: number) => { const n = Math.max(1, Math.round(chars / 2500)); return n === 1 ? "1 pàgina" : `unes ${n} pàgines`; };
const dayOf = (iso: string) => new Date(iso).toLocaleDateString("ca-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "numeric", year: "numeric" });
const WITH_QUIZ = new Set(["aws", "tfm", "gci"]); // la ruta de cada app és el nom de l'àrea
const FOLDERS = "webkitdirectory" in HTMLInputElement.prototype && matchMedia("(hover: hover)").matches; // al mòbil no se'n trien

/** Documentació que té en compte l'assistent de cada aprenentatge: es veu, s'apaga, s'afegeix i es treu. */
export function StudyDocuments() {
  const [areas, setAreas] = useState<StudyArea[]>([]);
  const [error, setError] = useState("");
  const load = () => api.studyDocuments().then(setAreas, (e: Error) => setError(e.message));
  useEffect(() => void load(), []);
  return (
    <section className="study-docs">
      <h2>Documentació de cada aprenentatge</h2>
      <p className="lead">En què es basa cada app: també ho tens dins de cada una, a «Els meus documents». El que hi afegeixis o en treguis val de seguida.</p>
      <ErrorMessage message={error} />
      {areas.map((area) => <Area key={area.area} area={area} reload={load} />)}
    </section>
  );
}

function Area({ area, reload }: { area: StudyArea; reload: () => Promise<void> }) {
  const count = area.documents.filter((d) => d.enabled).length + area.sources.filter((s) => s.enabled).length;
  return (
    <details className="study-area">
      <summary>{nameOf(area.area)} <span className="muted">{count === 1 ? "1 font" : `${count} fonts`}</span></summary>
      <AreaDocuments area={area} reload={reload} />
    </details>
  );
}

/** Els documents d'una app, del més nou al més vell, i la capsa per afegir-ne: triant-los, o arrossegant fitxers o carpetes. */
export function AreaDocuments({ area, reload }: { area: StudyArea; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState<{ added: number; problems: string[] }>();
  const [over, setOver] = useState(false);
  const [removing, setRemoving] = useState<StudyDocument>();
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const documents = [...area.documents].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);

  async function run(label: string, work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(label);
    setError("");
    setReport(undefined);
    try { await work(); } catch (reason) { setError((reason as Error).message); }
    await reload();
    setBusy("");
  }
  const add = (list: Promise<Picked[]> | Picked[]) => void run("Mirant què hi ha…", async () => {
    const { files: good, skipped } = sortOut(await list);
    const problems = skipped.map((path) => `«${path}» no és un PDF, .odt, .docx, .txt o .md.`);
    let added = 0;
    for (const [n, { file, name }] of good.entries()) { // un fitxer dolent no atura els altres
      setBusy(`${good.length > 1 ? `${n + 1} de ${good.length}: ` : ""}afegint «${name}»…`);
      try {
        await api.addStudyDocument(area.area, name, await readDocument(file));
        added++;
      } catch (reason) { const why = (reason as Error).message; problems.push(why.includes(`«${file.name}»`) ? why : `«${name}»: ${why}`); }
    }
    if (added || problems.length) setReport({ added, problems });
    else setError("Aquí no hi ha cap document.");
  });

  return (
    <div className="study-docs-area">
      <div className={`mem-drop${over ? " over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(fromDrop(e.dataTransfer)); }}>
        <input ref={files} type="file" accept={ACCEPT} multiple hidden aria-label={`Documents per a ${nameOf(area.area)}`} onChange={(e) => { add(fromInput(e.target.files)); e.target.value = ""; }} />
        <input ref={folder} type="file" multiple hidden aria-label={`Carpeta per a ${nameOf(area.area)}`} {...{ webkitdirectory: "" }} onChange={(e) => { add(fromInput(e.target.files)); e.target.value = ""; }} />
        <button type="button" className="quiz-cta" disabled={!!busy} onClick={() => files.current?.click()}>+ Afegeix documents</button>
        {FOLDERS && <button type="button" className="link" disabled={!!busy} onClick={() => folder.current?.click()}>Tria una carpeta</button>}
        <span className="muted" role="status">{busy || (FOLDERS ? "O arrossega aquí tots els fitxers o la carpeta sencera. PDF, Word, LibreOffice o text." : "PDF, Word, LibreOffice o text. En pots triar uns quants de cop.")}</span>
      </div>
      <ErrorMessage message={error} />
      {report && (
        <div className="study-report" role="status">
          {report.added === 1 ? "1 document afegit." : `${report.added} documents afegits.`}
          {report.problems.length > 0 && <> {report.problems.length === 1 ? "Aquest no s'ha afegit:" : `Aquests ${report.problems.length} no s'han afegit:`}<ul>{report.problems.map((text) => <li key={text}>{text}</li>)}</ul></>}
        </div>
      )}
      <ul className="study-list">
        {documents.map((doc) => (
          <li key={doc.id} className={doc.enabled ? "" : "off"}>
            <input type="checkbox" checked={doc.enabled} disabled={!!busy} aria-label={`Té en compte ${doc.filename}`} onChange={() => void run("Desant…", () => api.setStudyDocument(doc.id, !doc.enabled))} />
            <span className="study-name"><strong>{doc.filename}</strong><span className="muted">Afegit el {dayOf(doc.created_at)} · {pagesOf(doc.chars)}{doc.enabled ? "" : " · apagat"}</span></span>
            {doc.enabled && WITH_QUIZ.has(area.area) && <Link className="link" to={`/${area.area}/quiz?tema=${encodeURIComponent(documentTopic(doc.filename))}`}>Quiz</Link>}
            <button type="button" className="link danger" disabled={!!busy} aria-label={`Treu ${doc.filename}`} onClick={() => setRemoving(doc)}>Treu</button>
          </li>
        ))}
        {area.sources.map((source) => <Source key={source.key} source={source} busy={!!busy} toggle={() => void run("Desant…", () => api.setStudySource(area.area, source.key, !source.enabled))} />)}
      </ul>
      {area.sources.some((s) => /^https?:/.test(s.url)) && <p className="muted small">Dels enllaços, l'assistent només en sap el títol i l'adreça. Si vols que en llegeixi el contingut, afegeix-ne el PDF.</p>}
      {removing && <ConfirmDialog title="Vols treure aquest document?" text={`«${removing.filename}» deixarà de comptar en aquest aprenentatge. El teu fitxer original no es toca.`}
        onNo={() => setRemoving(undefined)} onYes={() => { setRemoving(undefined); void run("Traient…", () => api.removeStudyDocument(removing.id)); }} />}
    </div>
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
