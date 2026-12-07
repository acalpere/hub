import { Link } from "react-router";
import { STUDY_DOCUMENTS, questionCountForDocument } from "../gci/examStudy";

export function GciDocuments() {
  return <section className="aws gci gci-documents">
    <h1>Normativa i documentació per estudiar</h1>
    <p className="lead">Textos oficials relacionats amb el qüestionari, amb els punts que convé dominar. L'Estatut de Catalunya queda separat i identificat com a material complementari.</p>
    <div className="gci-document-grid">{STUDY_DOCUMENTS.map((document) => {
      const count = questionCountForDocument(document.topicSlugs);
      return <article key={document.id} className="gci-document-card">
        <header><span>{document.status}</span>{count > 0 && <b>{count} preguntes relacionades</b>}</header>
        <h2>{document.title}</h2><p>{document.description}</p>
        <h3>Què cal revisar</h3><ul>{document.focus.map((point) => <li key={point}>{point}</li>)}</ul>
        <div className="gci-document-actions"><a href={document.url} target="_blank" rel="noreferrer">Obre el text oficial ↗</a>
          {"secondaryUrl" in document && document.secondaryUrl && <a href={document.secondaryUrl} target="_blank" rel="noreferrer">Document relacionat ↗</a>}
          {document.topicSlugs[0] && <Link to={`/gci/preguntes?ordre=tema&tema=${document.topicSlugs[0]}`}>Practica les preguntes</Link>}
        </div>
      </article>;
    })}</div>
  </section>;
}
