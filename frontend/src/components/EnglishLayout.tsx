import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { AssistContextSetter, type AssistContext } from "../gci/assistContext";
import { ENGLISH, englishPart, type EnglishPart } from "../phrasal/parts";
import { EnglishLogo } from "./EnglishLogo";
import { StudyAssistant } from "./StudyAssistant";

/** Capçalera de tot l'anglès: el nom i un menú amb els apartats, com el de Gestió. */
function EnglishMenu({ part }: { part: EnglishPart }) {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  return <header className="aws gci english-head">
    <div className="english-name">
      {key !== "default" && pathname !== part.base && <button type="button" className="aws-back-btn" aria-label="Enrere" title="Enrere" onClick={() => navigate(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
      <Link to="/angles">Anglès</Link>
    </div>
    <nav className="tabs" aria-label="Apartats d'anglès">
      {ENGLISH.map(({ base, name }) => <NavLink key={base} to={base} className="tab">{name}</NavLink>)}
    </nav>
  </header>;
}

export function EnglishLayout() {
  const [context, setContext] = useState<AssistContext | null>(null);
  const { pathname } = useLocation();
  const part = englishPart(pathname);
  return <AssistContextSetter.Provider value={setContext}><div className="aws-shell gci-shell phrasal-shell">
    <EnglishMenu part={part} />
    <Outlet />
    <StudyAssistant key={part.area} mode={part.area} explain="Explica'm millor això que he seleccionat: què vol dir, com es fa servir i un parell d'exemples en anglès amb la traducció."
      storageKey={`${part.area}-session`} label={`Assistent de ${part.name.toLowerCase()}`} logo={<EnglishLogo name={part.name} />} drawer={`${part.base}/calaix`}
      save={part.save} placeholder={part.placeholder} hint={part.hint} context={context} starters={part.starters} />
  </div></AssistContextSetter.Provider>;
}
