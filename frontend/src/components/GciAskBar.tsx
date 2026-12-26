import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { api } from "../api";
import { blockForTopic, topicBySlug } from "../gci/content";
import { AssistContextSetter, type AssistContext } from "../gci/assistContext";
import { GciLawProvider } from "./GciLawViewer";
import { GciLogo } from "./GciLogo";
import { StudyAssistant } from "./StudyAssistant";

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
  if (section === "documents") return "Els meus documents";
  if (section === "calaix") return "Calaix de sastre";
  if (section === "glossari") return "Glossari";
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
  return <AssistContextSetter.Provider value={setContext}><GciLawProvider><div className="aws-shell gci-shell">
    <GciCrumbs />
    <Outlet />
    <StudyAssistant mode="gci" explain="Explica'm millor això que he seleccionat: què vol dir, per què és important i com pot sortir a l'examen de l'oposició GSI."
      storageKey="gci-session" label="Assistent GCI" logo={<GciLogo />} drawer="/gci/calaix"
      save={(q, a) => api.saveGciAnswer(q, a)} placeholder="Què vols estudiar o practicar?"
      hint={context ? "Pregunta el que no entenguis del que estàs llegint." : "Pregunta qualsevol tema del programa GSI A2, demana una explicació o assaja un supòsit pràctic."}
      context={context} starters={["Explica'm això amb altres paraules", "Posa'm un exemple", "Què és el que més cau a l'examen d'aquí?"]} />
  </div></GciLawProvider></AssistContextSetter.Provider>;
}
