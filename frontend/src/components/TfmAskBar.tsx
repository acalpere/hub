import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { api } from "../api";
import { architectureBySlug, conceptBySlug, sectionBySlug } from "../tfm/content";
import { useMemory } from "../tfm/memory";
import { LoadingSpinner } from "./LoadingSpinner";
import { StudyAssistant } from "./StudyAssistant";
import { TfmLogo } from "./TfmLogo";
import { MentionedFigures } from "../tfm/Figures";

function titleFor(section: string, slug?: string) {
  if (section === "capitols") return slug ? sectionBySlug(slug)?.title : "Capítols";
  if (section === "conceptes") return slug ? conceptBySlug(slug)?.name : "Conceptes";
  if (section === "arquitectura") return slug ? architectureBySlug(slug)?.name : "Arquitectura";
  if (section === "quiz") return "Quiz";
  if (section === "calaix") return "Calaix de sastre";
  if (section === "glossari") return "Glossari";
  if (section === "decisions") return "Decisions";
  if (section === "documents") return "Els meus documents";
  if (section === "memoria") return "Memòria";
  if (section === "repas") return "Repàs general";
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

export const TFM_EXPLAIN = "Explica'm millor això que he seleccionat de la memòria: què vol dir, per què és important al TFM i com ho defensaria davant del tribunal.";

export function TfmLayout() {
  const { pathname } = useLocation();
  const memory = useMemory(); // la memòria que val: la pujada, si n'hi ha
  const review = pathname.startsWith("/tfm/repas"); // el Repàs general ja té l'assistent al costat
  if (!memory.ready) return <LoadingSpinner />;
  return (
    <div className={`aws-shell tfm-shell${review ? " tfm-shell-review" : ""}`}>
      <TfmCrumbs />
      <Outlet key={memory.version} />
      {!review && <StudyAssistant mode="tfm" explain={TFM_EXPLAIN} storageKey="tfm-session" label="Assistent del TFM" logo={<TfmLogo />} drawer="/tfm/calaix"
        save={(q, a) => api.saveTfmAnswer(q, a)} placeholder="Què vols entendre o assajar?" hint="Pregunta qualsevol detall de la memòria, de P1/P2 o de l'arquitectura AWS. Si vols que et comenti una gràfica, digues-ne el número (p. ex. «comenta'm la figura 5.3»)."
        extras={(answer) => <MentionedFigures text={answer} />} />}
    </div>
  );
}
