import { AwsLogo } from "./AwsLogo";
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";
import { architectureBySlug, serviceBySlug } from "../aws/content";
import { NEEDS } from "../aws/needs";
import { api } from "../api";
import { StudyAssistant } from "./StudyAssistant";
import { useState } from "react";
import { AssistContextSetter, type AssistContext } from "../gci/assistContext";

interface Crumb { label: string; to?: string }

const pretty = (slug: string) => decodeURIComponent(slug).replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

// Ruta de la pàgina on ets, al costat del logo: AWS / Serveis / Còmput / EC2. Cada tros és un enllaç per tornar enrere.
function crumbsFor(pathname: string, cat: string | null): Crumb[] {
  const [, , section, slug] = pathname.split("/");
  const out: Crumb[] = [];
  switch (section) {
    case "serveis": {
      out.push({ label: "Serveis", to: "/aws/serveis" });
      const s = slug ? serviceBySlug(slug) : undefined;
      const category = s?.category ?? cat;
      if (category) out.push({ label: category, to: s ? `/aws/serveis?cat=${encodeURIComponent(category)}` : undefined });
      if (s) out.push({ label: s.name });
      break;
    }
    case "arquitectures":
      out.push({ label: "Arquitectura", to: "/aws/arquitectures" });
      if (slug) out.push({ label: architectureBySlug(slug)?.name ?? pretty(slug) });
      break;
    case "necessitats":
      out.push({ label: "Necessitats", to: "/aws/necessitats" });
      if (slug) out.push({ label: NEEDS.find((n) => n.slug === slug)?.name ?? pretty(slug) });
      break;
    case "quiz":
      out.push({ label: "Quiz" });
      break;
    case "documents":
      out.push({ label: "Els meus documents" });
      break;
    case "calaix":
      out.push({ label: "Calaix de sastre" });
      break;
    case "glossari":
      out.push({ label: "Glossari" });
      break;
    case "subratllats":
      out.push({ label: "Subratllats" });
      break;
    case "simulacre":
      out.push({ label: "Simulacre Professional" });
      break;
  }
  // L'últim tros és on ets: no és enllaç.
  if (out.length) out[out.length - 1] = { label: out[out.length - 1]!.label };
  return out;
}

function AwsCrumbs() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const crumbs = crumbsFor(pathname, params.get("cat"));
  // Enrere de veritat (el que has visitat abans, p. ex. el servei d'on véns al quiz), només si hi ha on tornar.
  const canBack = key !== "default" && crumbs.length > 0;
  return (
    <nav className="aws aws-crumbs" aria-label="On ets">
      {canBack && (
        <button type="button" className="aws-back-btn" aria-label="Enrere" title="Enrere" onClick={() => navigate(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      )}
      <Link to="/aws" className="aws-crumb-home" aria-label="AWS: portada" aria-current={crumbs.length ? undefined : "page"}>
        <AwsLogo height={34} />
        {!crumbs.length && <span>AWS</span>}
      </Link>
      {crumbs.map((c, i) => (
        <span key={`${i}-${c.label}`} className="aws-crumb">
          {i > 0 && <span className="aws-crumb-sep" aria-hidden="true">/</span>}
          {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
        </span>
      ))}
    </nav>
  );
}

// Assistent d'AWS (model de referència de totes les seccions d'estudi): vegeu StudyAssistant.
export function AwsLayout() {
  // La pàgina oberta (p. ex. la pregunta del simulacre) pot dir a l'assistent de què parlar.
  const [context, setContext] = useState<AssistContext | null>(null);
  return (
    <AssistContextSetter.Provider value={setContext}>
    <div className="aws-shell">
      <AwsCrumbs />
      <Outlet />
      <StudyAssistant mode="aws" explain="Explica'm millor això que he seleccionat: què vol dir, quan importa a l'hora de dissenyar i com pot sortir a l'examen d'AWS Solutions Architect."
        storageKey="aws-session" label="Assistent d'AWS: què necessites?" logo={<AwsLogo alt="AWS" className="concept-logo" height={30} />}
        drawer="/aws/calaix" save={(q, a) => api.saveAwsAnswer(q, a)} placeholder="Què necessites?" hint="Què volem saber avui?"
        context={context} starters={context ? ["Ajuda'm a raonar-la sense dir-me la resposta", "Quins requisits són la clau?", "Per què fallen les altres opcions?"] : []} />
    </div>
    </AssistContextSetter.Provider>
  );
}
