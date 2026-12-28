import { EnglishLogo } from "../components/EnglishLogo";
import { useGlossary } from "../glossary/store";
import { usePrepositions } from "../phrasal/prepositions";
import { usePhrasalVerbs } from "../phrasal/store";
import { useStudyDocuments } from "../study/documents";
import { HomeTile } from "./PhrasalPage";

/** Portada d'«Anglès»: les dues parts i el que comparteixen. */
export function EnglishHome() {
  const { verbs } = usePhrasalVerbs();
  const { guide } = usePrepositions();
  const glossary = useGlossary("phrasal");
  const documents = useStudyDocuments("phrasal");
  return <section className="aws gci phrasal aws-home">
    <div className="gci-hero">
      <EnglishLogo />
      <h1>Anglès</h1>
      <p>Els phrasal verbs i les preposicions, amb el mateix assistent.</p>
    </div>
    <nav className="aws-tiles" aria-label="Parts d'anglès">
      <HomeTile to="/phrasal" icon="talk" title="Phrasal verbs" text="Practicar, triar els que ja saps, llista i conversa" count={verbs?.length} />
      <HomeTile to="/angles/preposicions" icon="place" title="Preposicions" text="At, in, on i quan no en cal cap" count={guide?.sections.length} />
    </nav>
    <nav className="aws-tiles" aria-label="Per a tot l'anglès">
      <HomeTile to="/phrasal/documents" icon="documents" title="Els meus documents" text="Mira els que hi ha, afegeix-ne o treu-ne" count={documents?.length} />
      <HomeTile to="/phrasal/calaix" icon="drawer" title="Calaix de sastre" text="Les respostes i correccions que has desat" />
      <HomeTile to="/phrasal/glossari" icon="glossary" title="Glossari" text="Separable, partícula, registre… en una frase" count={glossary?.length} />
    </nav>
  </section>;
}
