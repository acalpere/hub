import { Link } from "react-router";
import { useOpenLaw } from "../components/GciLawViewer";
import { OFFICIAL_QUESTIONS } from "../gci/examStudy";
import { FEATURED_LAWS, LAWS, LAW_GROUPS, QUESTION_REFS, lawBySlug, officialUrl } from "../gci/normes";

function questionsCiting(slug: string) {
  return Object.values(QUESTION_REFS).filter((refs) => refs.some((ref) => ref.law === slug)).length;
}

function questionsInTopics(topicSlugs: string[]) {
  return OFFICIAL_QUESTIONS.filter((question) => topicSlugs.includes(question.topicSlug)).length;
}

function LawCard({ slug, focus, topicSlugs, tone }: { slug: string; focus: string[]; topicSlugs: string[]; tone: number }) {
  const open = useOpenLaw();
  const law = lawBySlug(slug);
  if (!law) return null;
  const cited = questionsCiting(slug);
  const related = questionsInTopics(topicSlugs);
  return <article className={`gci-document-card tone-${tone}`}>
    <header><span>{law.short}</span>{cited > 0 ? <b>{cited} {cited === 1 ? "pregunta la cita" : "preguntes la citen"}</b> : related > 0 ? <b>{related} preguntes del tema</b> : null}</header>
    <h2>{law.title}</h2>
    <h3>Què cal revisar</h3>
    <ul>{focus.map((point) => <li key={point}>{point}</li>)}</ul>
    <div className="gci-document-actions">
      <button type="button" className="gci-read" onClick={() => open({ law: slug })}>Llegeix-la aquí</button>
      <a href={officialUrl(law)} target="_blank" rel="noreferrer">{law.source === "boe" ? "BOE" : "EUR-Lex"} ↗</a>
      {topicSlugs[0] && <Link to={`/gci/preguntes?ordre=tema&tema=${topicSlugs[0]}`}>Practica les preguntes</Link>}
    </div>
  </article>;
}

export function GciDocuments() {
  const open = useOpenLaw();
  const estatut = FEATURED_LAWS.find((item) => item.slug === "estatut")!;
  const featured = FEATURED_LAWS.filter((item) => item.slug !== "estatut");
  return <section className="aws gci gci-documents">
    <h1>Normativa per estudiar</h1>
    <p className="lead">Els textos oficials consolidats, dins la web: obre'ls en una finestra, tria articles, cerca paraules o llegeix-los sencers.</p>

    <h2 className="gci-docs-h">Les normes clau del qüestionari</h2>
    <div className="gci-document-grid">{featured.map((item, index) => <LawCard key={item.slug} {...item} tone={index % 5} />)}</div>

    <h2 className="gci-docs-h">Estatut d'autonomia de Catalunya</h2>
    <p className="muted gci-docs-note">No és un epígraf del programa estatal GSI, però el tens aquí per consultar-lo i estudiar-lo.</p>
    <div className="gci-document-grid single"><LawCard {...estatut} tone={4} /></div>

    <h2 className="gci-docs-h">Tota la normativa del programa</h2>
    <div className="gci-law-groups">{LAW_GROUPS.map((group) => <section key={group} className="gci-law-group">
      <h3>{group}</h3>
      <ul>{LAWS.filter((law) => law.group === group).map((law) => <li key={law.slug}>
        <button type="button" className="gci-law-link" onClick={() => open({ law: law.slug })}><b>{law.short}</b><span>{law.title}</span></button>
      </li>)}</ul>
    </section>)}</div>
  </section>;
}
