import { useEffect, useRef, useState } from "react";
import { api, type TfmMemoryVersion } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { META } from "../tfm/content";
import { adapt, pendingParts, uploadMemory, useMemory, switchVersion } from "../tfm/memory";

const when = (iso: string) => new Date(iso).toLocaleString("ca-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
const NAMES: Record<string, string> = { concepts: "Conceptes", architectures: "Arquitectura", glossary: "Glossari" };
const nameOf = (part: string) => NAMES[part] ?? `Decisions · ${part.replace("decisions/", "")}`;

/** Pujar una memòria nova: el document mana, i tot el contingut d'estudi s'hi adapta. */
export function TfmMemoryPage() {
  const { memory, step, done, total, error, version } = useMemory();
  const [versions, setVersions] = useState<TfmMemoryVersion[]>([]);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => void api.tfmMemoryVersions().then(setVersions).catch(() => undefined), [version]);

  const busy = !!step;
  const pending = pendingParts(memory);
  const reviewed = memory?.derived.filter((d) => d.reviewed) ?? [];
  const touched = reviewed.filter((d) => [d.changes.changed, d.changes.added, d.changes.removed].some((list) => list?.length));
  const take = (file?: File) => { if (file && !busy) void uploadMemory(file); };

  return (
    <section className="aws tfm aws-page tfm-memory">
      <h1>Memòria</h1>
      <p className="lead">Puja el document nou i tot s'hi adapta: capítols, figures, respostes de l'assistent, quiz, decisions, conceptes, arquitectura i glossari.</p>
      <p className="muted">Ara val <strong>{META.source}</strong>, desada el {when(META.source_updated_at)}.</p>

      <div className={`mem-drop${over ? " over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
        <input ref={input} type="file" accept=".odt" hidden aria-label="Document de la memòria" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" className="quiz-cta" disabled={busy} onClick={() => input.current?.click()}>Tria el document (.odt)</button>
        <span className="muted">o arrossega'l aquí</span>
      </div>

      {busy && <div className="mem-progress" role="status">
        <p>{step}{total > 0 && ` ${done} de ${total}`}</p>
        <progress value={total ? done : undefined} max={total || undefined} />
        <p className="muted">Pots continuar estudiant, però no tanquis la pestanya fins que acabi.</p>
      </div>}
      <ErrorMessage message={error} />
      {!busy && pending.length > 0 && <p className="mem-pending">
        Falten per adaptar {pending.length === 1 ? "1 grup" : `${pending.length} grups`} de contingut.{" "}
        <button type="button" className="ghost" onClick={() => void adapt()}>Continua</button>
      </p>}

      {memory && reviewed.length > 0 && <>
        <h2>Què ha canviat</h2>
        {touched.length === 0 && <p className="muted">Cap fitxa no s'ha hagut de tocar.</p>}
        {touched.map(({ part, changes }) => (
          <details key={part} className="mem-changes">
            <summary>{nameOf(part)} <span className="muted">{[
              changes.changed?.length && `${changes.changed.length} ${changes.changed.length === 1 ? "canviada" : "canviades"}`,
              changes.added?.length && `${changes.added.length} ${changes.added.length === 1 ? "nova" : "noves"}`,
              changes.removed?.length && `${changes.removed.length} ${changes.removed.length === 1 ? "treta" : "tretes"}`,
            ].filter(Boolean).join(" · ")}</span></summary>
            <ul>
              {changes.changed?.map((title) => <li key={`c${title}`}>{title}</li>)}
              {changes.added?.map((title) => <li key={`a${title}`}><b>Nova:</b> {title}</li>)}
              {changes.removed?.map((title) => <li key={`r${title}`}><b>Treta:</b> {title}</li>)}
            </ul>
          </details>
        ))}
      </>}

      {versions.length > 0 && <>
        <h2>Versions</h2>
        <ul className="mem-versions">
          {versions.map((v) => (
            <li key={v.id}>
              <span><strong>{v.filename}</strong><span className="muted">pujada el {when(v.created_at)}</span></span>
              {v.active ? <span className="tile-count">Val ara</span> : <button type="button" className="ghost" disabled={busy} onClick={() => void switchVersion(v.id)}>Torna a aquesta</button>}
            </li>
          ))}
          <li>
            <span><strong>La que porta l'aplicació</strong></span>
            {memory === null ? <span className="tile-count">Val ara</span> : <button type="button" className="ghost" disabled={busy} onClick={() => void switchVersion(null)}>Torna a aquesta</button>}
          </li>
        </ul>
      </>}
    </section>
  );
}
