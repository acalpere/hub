import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { api } from "../api";
import { blockForTopic, topicBySlug } from "../gci/content";
import { AssistContextSetter, type AssistContext } from "../gci/assistContext";
import { GciLawProvider } from "./GciLawViewer";
import { GciLogo } from "./GciLogo";
import { Conversation, MicButton, useDictation, useTutor, type Turn } from "./TutorChat";

function pairs(turns: Turn[]) {
  return turns.flatMap((turn, index) => {
    const question = turns[index - 1];
    return turn.role === "assistant" && question?.role === "user" ? [{ q: question.text, a: turn.text }] : [];
  });
}

function titleFor(section: string, slug?: string) {
  if (section === "temari") {
    const topic = slug ? topicBySlug(slug) : undefined;
    const block = slug ? blockForTopic(slug) : undefined;
    return topic && block ? `B${block.number} · T${topic.number} · ${topic.title}` : "Temari";
  }
  if (section === "fonts") return "Fonts";
  if (section === "examens") return "Exàmens";
  if (section === "preguntes") return "Test oficial";
  if (section === "documentacio") return "Documentació";
  if (section === "quiz") return "Quiz";
  if (section === "calaix") return "Calaix de sastre";
  if (section === "subratllats") return "Subratllats";
  return undefined;
}

function GciCrumbs() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const [, , section = "", slug] = pathname.split("/");
  const title = titleFor(section, slug);
  return <nav className="aws gci-crumbs aws-crumbs" aria-label="On ets">
    {key !== "default" && title && <button type="button" className="aws-back-btn" aria-label="Enrere" title="Enrere" onClick={() => navigate(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
    <Link to="/gci" className="aws-crumb-home" aria-label="GCI: portada"><GciLogo compact /></Link>
    {title && <span className="aws-crumb">{slug ? <Link to="/gci/temari">Temari</Link> : <span aria-current="page">{title}</span>}</span>}
    {slug && <span className="aws-crumb"><span className="aws-crumb-sep">/</span><span aria-current="page">{title}</span></span>}
  </nav>;
}

export function GciLayout() {
  const [context, setContext] = useState<AssistContext | null>(null);
  const chat = useTutor({ mode: "gci", storageKey: "gci-session", service: context?.service ?? "", concept: context?.concept ?? "" });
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
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = before; };
  }, [open]);

  function send(event?: FormEvent) {
    event?.preventDefault();
    if (!text.trim() || chat.busy) return;
    chat.ask(text);
    setText("");
    setTab("chat");
  }

  return <AssistContextSetter.Provider value={setContext}><GciLawProvider><div className="aws-shell gci-shell">
    <GciCrumbs />
    <Outlet />
    <div className="aws-fab-dock"><button type="button" className="aws-fab gci-fab" aria-label="Assistent GCI" onClick={() => setOpen(true)}>?</button></div>
    {open && createPortal(<div className="dlg-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
      <div className="dlg aws-assist" role="dialog" aria-modal="true" aria-label="Assistent GCI">
        <div className="concept-head"><GciLogo /><button type="button" className="concept-x" aria-label="Tanca" onClick={() => setOpen(false)}>×</button></div>
        <div className="aws-tabs">
          <button type="button" className="link" aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>Conversa</button>
          <button type="button" className="link" aria-pressed={tab === "history"} onClick={() => setTab("history")}>Historial ({history.length})</button>
          <Link to="/gci/calaix" className="link" onClick={() => setOpen(false)}>Calaix de sastre</Link>
          {chat.turns.length > 0 && <button type="button" className="link aws-new" onClick={() => { chat.clear(); setTab("chat"); }}>Nova conversa</button>}
        </div>
        <div className="aws-assist-body">{tab === "chat" ? <>
          {context && <p className="gci-assist-context">Ara llegeixes: <strong>{context.label}</strong>. Pregunta el que no entenguis i t'ho explico a partir d'aquí.</p>}
          {chat.turns.length === 0 && !chat.busy && !context && <p className="muted aws-hint">Pregunta qualsevol tema del programa GSI A2, demana una explicació o assaja un supòsit pràctic.</p>}
          {chat.turns.length === 0 && !chat.busy && context && <div className="chat-starters">
            {["Explica'm això amb altres paraules", "Posa'm un exemple", "Què és el que més cau a l'examen d'aquí?"].map((starter) => <button key={starter} type="button" onClick={() => chat.ask(starter)}>{starter}</button>)}
          </div>}
          <Conversation turns={chat.turns} busy={chat.busy} error={chat.error} onSave={async (q, a) => void (await api.saveGciAnswer(q, a))} />
        </> : <div className="aws-history">
          {history.length === 0 && <p className="muted">Encara no has fet cap pregunta en aquesta sessió.</p>}
          {[...history].reverse().map((item, index) => <details key={`${index}-${item.q}`} className="aws-hist-item"><summary>{item.q}</summary><p>{item.a}</p><button type="button" className="link save-answer" onClick={() => void api.saveGciAnswer(item.q, item.a)}>Desa al calaix de sastre</button></details>)}
        </div>}</div>
        <form className="aws-ask" onSubmit={send}>
          <textarea ref={field} rows={1} value={text} onChange={(event) => setText(event.target.value)} placeholder="Què vols estudiar o practicar?" aria-label="Pregunta" maxLength={600} />
          {voice.supported && <MicButton listening={voice.listening} onClick={voice.toggle} />}
          <button type="submit" disabled={chat.busy || !text.trim()}>Envia</button>
        </form>
      </div>
    </div>, document.body)}
  </div></GciLawProvider></AssistContextSetter.Provider>;
}
