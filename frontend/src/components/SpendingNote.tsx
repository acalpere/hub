import { useEffect, useState } from "react";
import { api, type StudySpending } from "../api";
import { spendingText } from "./spending";

/**
 * Racó de l'assistent amb els euros gastats i el final del període de facturació. Es posa al dia en obrir l'assistent
 * i quan s'acaba cada resposta, escrita o llegida en veu alta (`settled`). Si no se sap, no es veu res.
 */
export function SpendingNote({ active, settled }: { active: boolean; settled: boolean }) {
  const [spending, setSpending] = useState<StudySpending | null>(null);
  useEffect(() => {
    if (!active || !settled) return;
    let current = true;
    api.studySpending().then((s) => { if (current) setSpending(s); }).catch(() => undefined);
    return () => { current = false; };
  }, [active, settled]);
  if (!spending) return null;
  const { spent, each, until, about } = spendingText(spending);
  return <p className="assist-spend" title={about}><strong>{spent}</strong>{each && <span>{each}</span>}<span>{until}</span></p>;
}
