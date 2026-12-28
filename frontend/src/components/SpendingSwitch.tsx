import { useEffect, useState } from "react";
import { api, type StudySpending } from "../api";
import { ErrorMessage } from "./ErrorMessage";
import { spendingParts } from "./spending";

/** Interruptor de la despesa a dalt de cada assistent (val a tots els aparells). Es compta encara que no es vegi. */
export function SpendingSwitch() {
  const [spending, setSpending] = useState<StudySpending | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { api.studySpending().then(setSpending).catch((e: Error) => setError(e.message)); }, []);

  async function change(shown: boolean) {
    setSaving(true);
    setError("");
    try {
      await api.showStudySpending(shown);
      setSpending((s) => s && { ...s, shown });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const parts = spending && spendingParts(spending);
  return (
    <div className="spend-switch">
      <label>
        <input type="checkbox" role="switch" checked={!!spending?.shown} disabled={!spending || saving} onChange={(e) => void change(e.target.checked)} />
        <span>
          <strong>Ensenya la despesa als assistents</strong>
          <span className="model-small">Euros gastats, consultes i final del període, a dalt a l'esquerra. Encara que no es vegi, es continua comptant.</span>
          {parts && <span className="model-small">Aquest mes, amb IVA. {parts}</span>}
        </span>
      </label>
      <ErrorMessage message={error} />
    </div>
  );
}
