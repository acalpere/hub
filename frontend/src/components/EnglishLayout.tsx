import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { api } from "../api";
import { AssistContextSetter, type AssistContext } from "../gci/assistContext";
import { EnglishLogo } from "./EnglishLogo";
import { StudyAssistant } from "./StudyAssistant";

// «Anglès» té dues parts, Phrasal verbs (/phrasal/…) i Preposicions (/angles/preposicions/…), i comparteixen l'assistent,
// els documents, el calaix i el glossari.
const PHRASAL: Record<string, string> = {
  tria: "Quins em sé?", practicar: "Practicar", llista: "Llista", particules: "Partícules", conversa: "Conversa",
};
const PRACTICE: Record<string, string> = { prova: "Posa't a prova", tradueix: "Digues-ho en anglès" };
const SHARED: Record<string, string> = { calaix: "Calaix de sastre", glossari: "Glossari", documents: "Els meus documents" };

/** On ets, després d'«Anglès»: nom i adreça de cada graó. */
function trail(pathname: string): [string, string][] {
  const [, area = "", first = "", second = ""] = pathname.split("/");
  if (area === "angles") {
    if (first !== "preposicions") return [];
    const last: [string, string][] = second ? [[PRACTICE[second] ?? `Apartat ${second}`, pathname]] : [];
    return [["Preposicions", "/angles/preposicions"], ...last];
  }
  if (SHARED[first]) return [[SHARED[first], pathname]];
  return [["Phrasal verbs", "/phrasal"], ...(PHRASAL[first] ? [[PHRASAL[first], pathname] as [string, string]] : [])];
}

function EnglishCrumbs() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const steps = trail(pathname);
  return <nav className="aws gci-crumbs aws-crumbs" aria-label="On ets">
    {key !== "default" && steps.length > 0 && <button type="button" className="aws-back-btn" aria-label="Enrere" title="Enrere" onClick={() => navigate(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
    <Link to="/angles" className="aws-crumb-home" aria-label="Anglès: portada"><EnglishLogo compact /></Link>
    {steps.map(([name, to], i) => <span key={to} className="aws-crumb">{i === steps.length - 1 ? <span aria-current="page">{name}</span> : <Link to={to}>{name}</Link>}</span>)}
  </nav>;
}

export function EnglishLayout() {
  const [context, setContext] = useState<AssistContext | null>(null);
  return <AssistContextSetter.Provider value={setContext}><div className="aws-shell gci-shell phrasal-shell">
    <EnglishCrumbs />
    <Outlet />
    <StudyAssistant mode="phrasal" explain="Explica'm millor això que he seleccionat: què vol dir, com es fa servir i un parell d'exemples en anglès amb la traducció."
      storageKey="phrasal-session" label="Assistent d'anglès" logo={<EnglishLogo />} drawer="/phrasal/calaix"
      save={(q, a) => api.savePhrasalAnswer(q, a)} placeholder="Què vols entendre?"
      hint="Pregunta què vol dir un phrasal verb, quina preposició hi va (at, in, on o cap) o com diries una cosa en anglès."
      context={context} starters={["Posa'm tres exemples més", "Amb què es pot confondre?", "Com ho diria de manera més formal?"]} />
  </div></AssistContextSetter.Provider>;
}
