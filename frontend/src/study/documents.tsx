/** Els documents que l'usuari ha afegit a una app d'estudi: per comptar-los i per triar-los com a tema d'un quiz. */
import { useEffect, useState } from "react";
import { api, type StudyDocument } from "../api";

// Els mateixos noms que a application/study_library.py.
const ALL = "Tots els meus documents";
const ONE = "Document: ";

export const documentTopic = (filename: string) => `${ONE}${filename}`;
export const isDocumentTopic = (topic: string) => topic === ALL || topic.startsWith(ONE);

export function useStudyDocuments(area: string): StudyDocument[] | undefined {
  const [documents, setDocuments] = useState<StudyDocument[]>();
  useEffect(() => {
    let here = true;
    api.studyDocuments().then((areas) => here && setDocuments(areas.find((a) => a.area === area)?.documents ?? []), () => undefined);
    return () => { here = false; };
  }, [area]);
  return documents;
}

/** Grup d'opcions «Els meus documents» del desplegable de temes; no surt si no n'hi ha cap d'actiu. */
export function DocumentTopics({ area, selected }: { area: string; selected: string }) {
  const active = (useStudyDocuments(area) ?? []).filter((d) => d.enabled).map((d) => documentTopic(d.filename));
  const topics = active.length ? [ALL, ...active] : [];
  if (isDocumentTopic(selected) && !topics.includes(selected)) topics.push(selected); // encara no han arribat
  if (!topics.length) return null;
  return (
    <optgroup label="Els meus documents">
      {topics.map((topic) => <option key={topic} value={topic}>{topic.replace(ONE, "")}</option>)}
    </optgroup>
  );
}
