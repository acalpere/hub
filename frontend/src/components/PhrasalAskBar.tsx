import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { api } from "../api";
import { AssistContextSetter, type AssistContext } from "../gci/assistContext";
import { PhrasalLogo } from "./PhrasalLogo";
import { StudyAssistant } from "./StudyAssistant";

const TITLES: Record<string, string> = {
  tria: "Quins em sé?", practicar: "Practicar", llista: "Llista", particules: "Partícules",
  conversa: "Conversa", calaix: "Calaix de sastre", glossari: "Glossari", documents: "Els meus documents",
};

function PhrasalCrumbs() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const title = TITLES[pathname.split("/")[2] ?? ""];
  return <nav className="aws gci-crumbs aws-crumbs" aria-label="On ets">
    {key !== "default" && title && <button type="button" className="aws-back-btn" aria-label="Enrere" title="Enrere" onClick={() => navigate(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
    <Link to="/phrasal" className="aws-crumb-home" aria-label="Phrasal verbs: portada"><PhrasalLogo compact /></Link>
    {title && <span className="aws-crumb"><span aria-current="page">{title}</span></span>}
  </nav>;
}

export function PhrasalLayout() {
  const [context, setContext] = useState<AssistContext | null>(null);
  return <AssistContextSetter.Provider value={setContext}><div className="aws-shell gci-shell phrasal-shell">
    <PhrasalCrumbs />
    <Outlet />
    <StudyAssistant mode="phrasal" explain="Explica'm millor això que he seleccionat: què vol dir, com es fa servir i un parell d'exemples en anglès amb la traducció."
      storageKey="phrasal-session" label="Assistent de phrasal verbs" logo={<PhrasalLogo />} drawer="/phrasal/calaix"
      save={(q, a) => api.savePhrasalAnswer(q, a)} placeholder="Quin phrasal verb vols entendre?"
      hint="Pregunta què vol dir un phrasal verb, quina diferència hi ha entre dos o com diries una cosa en anglès."
      context={context} starters={["Posa'm tres exemples més", "Amb què es pot confondre?", "Com ho diria de manera més formal?"]} />
  </div></AssistContextSetter.Provider>;
}
