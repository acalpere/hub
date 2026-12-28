import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api, type StudyArea } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { AreaDocuments } from "../components/StudyDocuments";

const WHERE: Record<string, string> = {
  tfm: "L'assistent, el quiz i el glossari s'hi basen, a més de la memòria.",
  aws: "L'assistent, el quiz, el simulacre, els tests i el glossari s'hi basen.",
  gci: "L'assistent, el quiz, els tests i el glossari s'hi basen.",
  prepositions: "L'assistent i el glossari de preposicions s'hi basen.",
  phrasal: "L'assistent, la conversa, les frases noves i el glossari s'hi basen.",
};

/** «Els meus documents» de cada app d'estudi. */
export function StudyDocumentsPage({ area }: { area: string }) {
  const [data, setData] = useState<StudyArea>();
  const [error, setError] = useState("");
  const load = () => api.studyDocuments().then((areas) => setData(areas.find((a) => a.area === area)), (e: Error) => setError(e.message));
  useEffect(() => void load(), [area]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className={`aws ${area} study-docs-page`}>
      <h1>Els meus documents</h1>
      <p className="study-note">{WHERE[area] ?? "L'assistent, el quiz i el glossari s'hi basen."} El que hi afegeixis o en treguis val de seguida.</p>
      {area === "tfm" && <p className="study-note">Si el que tens és una versió nova del TFM, puja-la a <Link to="/tfm/memoria">Memòria</Link>: així també canvien els capítols.</p>}
      <ErrorMessage message={error} />
      {data ? <AreaDocuments area={data} reload={load} /> : !error && <LoadingSpinner />}
    </section>
  );
}
