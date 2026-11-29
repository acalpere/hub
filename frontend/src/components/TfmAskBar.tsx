import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { api } from "../api";
import { architectureBySlug, conceptBySlug, sectionBySlug } from "../tfm/content";
import { Conversation, MicButton, useDictation, useTutor, type Turn } from "./TutorChat";
import { TfmLogo } from "./TfmLogo";

function pairs(turns: Turn[]) {
  return turns.flatMap((turn, index) => {
    const question = turns[index - 1];
    return turn.role === "assistant" && question?.role === "user"
      ? [{ q: question.text, a: turn.text }]
      : [];
  });
}

function titleFor(section: string, slug?: string) {
  if (section === "capitols") return slug ? sectionBySlug(slug)?.title : "Capítols";
  if (section === "conceptes") return slug ? conceptBySlug(slug)?.name : "Conceptes";
  if (section === "arquitectura") return slug ? architectureBySlug(slug)?.name : "Arquitectura";
  if (section === "quiz") return "Quiz";
  if (section === "calaix") return "Calaix de sastre";
  return undefined;
}

function TfmCrumbs() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const [, , section = "", slug] = pathname.split("/");
  const title = titleFor(section, slug);
  const root = section ? `/tfm/${section}` : "/tfm";
  return (
    <nav className="aws tfm-crumbs aws-crumbs" aria-label="On ets">
      {key !== "default" && title && (
        <button type="button" className="aws-back-btn" aria-label="Enrere" title="Enrere" onClick={() => navigate(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      )}
      <Link to="/tfm" className="aws-crumb-home" aria-label="TFM: portada">
        <TfmLogo compact />
      </Link>
      {title && (
        <span className="aws-crumb">
          {slug ? <Link to={root}>{titleFor(section)}</Link> : <span aria-current="page">{title}</span>}
        </span>
      )}
      {slug && <span className="aws-crumb"><span className="aws-crumb-sep">/</span><span aria-current="page">{title}</span></span>}
    </nav>
  );
}

export function TfmLayout() {
  const chat = useTutor({ mode: "tfm", storageKey: "tfm-session" });
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "history">("chat");
  const history = useMemo(() => pairs(chat.turns), [chat.turns]);
  const field = useRef<HTMLTextAreaElement>(null);
  const voice = useDictation((said) => setText((current) => `${current} ${said}`.trim()), chat.setError);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = before;
    };
  }, [open]);

  function send(event?: FormEvent) {
    event?.preventDefault();
    if (!text.trim() || chat.busy) return;
    chat.ask(text);
    setText("");
    setTab("chat");
  }

  return (
    <div className="aws-shell tfm-shell">
      <TfmCrumbs />
      <Outlet />
      <div className="aws-fab-dock">
        <button type="button" className="aws-fab tfm-fab" aria-label="Assistent del TFM" onClick={() => setOpen(true)}>?</button>
      </div>
      {open && createPortal(
        <div className="dlg-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
          <div className="dlg aws-assist" role="dialog" aria-modal="true" aria-label="Assistent del TFM">
            <div className="concept-head">
              <TfmLogo />
              <button type="button" className="concept-x" aria-label="Tanca" onClick={() => setOpen(false)}>×</button>
            </div>
            <div className="aws-tabs">
              <button type="button" className="link" aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>Conversa</button>
              <button type="button" className="link" aria-pressed={tab === "history"} onClick={() => setTab("history")}>Historial ({history.length})</button>
              <Link to="/tfm/calaix" className="link" onClick={() => setOpen(false)}>Calaix de sastre</Link>
              {chat.turns.length > 0 && <button type="button" className="link aws-new" onClick={() => { chat.clear(); setTab("chat"); }}>Nova conversa</button>}
            </div>
            <div className="aws-assist-body">
              {tab === "chat" ? (
                <>
                  {chat.turns.length === 0 && !chat.busy && <p className="muted aws-hint">Pregunta qualsevol detall de la memòria, de P1/P2 o de l'arquitectura AWS.</p>}
                  <Conversation turns={chat.turns} busy={chat.busy} error={chat.error} onSave={async (q, a) => void (await api.saveTfmAnswer(q, a))} />
                </>
              ) : (
                <div className="aws-history">
                  {history.length === 0 && <p className="muted">Encara no has fet cap pregunta en aquesta sessió.</p>}
                  {[...history].reverse().map((item, index) => (
                    <details key={`${index}-${item.q}`} className="aws-hist-item">
                      <summary>{item.q}</summary>
                      <p>{item.a}</p>
                      <button type="button" className="link save-answer" onClick={() => void api.saveTfmAnswer(item.q, item.a)}>Desa al calaix de sastre</button>
                    </details>
                  ))}
                </div>
              )}
            </div>
            <form className="aws-ask" onSubmit={send}>
              <textarea ref={field} autoFocus rows={1} value={text} onChange={(event) => setText(event.target.value)} placeholder="Què vols entendre o assajar?" aria-label="Pregunta" maxLength={600} />
              {voice.supported && <MicButton listening={voice.listening} onClick={voice.toggle} />}
              <button type="submit" disabled={chat.busy || !text.trim()}>Envia</button>
            </form>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
