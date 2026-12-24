import { useEffect, useState } from "react";
import { api, type TutorModel } from "../api";
import { ErrorMessage } from "./ErrorMessage";

const money = (n: number, digits = 2) => n.toLocaleString("ca-ES", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const MONTH = 300; // preguntes al mes que es fan servir d'exemple

// Una pregunta en cèntims: «4,6 cèntims», «0,2 cèntims».
const cents = (dollars: number) => `${money(dollars * 100, 1)} cèntims`;

// Model de Claude de tots els assistents d'estudi (els d'ara i els que vinguin). El canvi val de seguida i a tot arreu.
export function TutorModelPicker() {
  const [models, setModels] = useState<TutorModel[]>([]);
  const [current, setCurrent] = useState("");
  const [answering, setAnswering] = useState(""); // qui respon de debò: un substitut si AWS té tancat el triat
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");

  const load = () => api.tutorModels().then((r) => { setModels(r.models); setCurrent(r.current); setAnswering(r.answering); });

  useEffect(() => {
    load().catch((e: Error) => setError(e.message));
  }, []);

  async function pick(key: string) {
    if (saving || key === current) return;
    setSaving(key);
    setError("");
    try {
      await api.setTutorModel(key);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving("");
    }
  }

  const now = models.find((m) => m.key === answering);
  const chosen = models.find((m) => m.key === current);
  const compare = (m: TutorModel) => {
    if (!now || m.key === answering) return "";
    const times = m.question_cost / now.question_cost;
    if (times > 0.95 && times < 1.05) return "Costa igual que l'actual";
    return times > 1 ? `Costa ${money(times, 1)} vegades el que costa l'actual` : `Costa el ${Math.max(1, Math.round(times * 100))}% del que costa l'actual`;
  };

  return (
    <section className="tutor-models">
      <h2>Assistents d'estudi</h2>
      <p className="lead">Model de Claude que respon a totes les apps d'aprenentatge. Del més barat al més car; el canvi val de seguida.</p>
      <ErrorMessage message={error} />
      {now && chosen && now !== chosen && <p className="model-closed">AWS encara no ha obert {chosen.name} al teu compte. Mentrestant respon {now.name}; quan l'obrin, hi passarà sol.</p>}
      <div className="model-list" role="radiogroup" aria-label="Model dels assistents d'estudi" aria-busy={!!saving}>
        {models.map((m) => (
          <button key={m.key} type="button" role="radio" aria-checked={m.key === current} className={`model-row${m.key === current ? " on" : ""}`} disabled={!!saving} onClick={() => void pick(m.key)}>
            <span className="model-what">
              <strong>{m.name}{m.key === current && <em>Triat</em>}{m.key === answering && <em>Respon ara</em>}{m.key === saving && <em>Desant…</em>}</strong>
              <span>{m.summary}</span>
              {!m.open && <span className="model-small">AWS encara no l'ha obert al teu compte.</span>}
              <span className="model-small">{m.in_eu ? "Es processa a la Unió Europea." : "Es pot processar fora de la UE i AWS pot guardar les preguntes 30 dies."}</span>
            </span>
            <span className="model-cost">
              <strong>{cents(m.question_cost)}</strong>
              <span>per pregunta</span>
              <span>{money(m.question_cost * MONTH)} $ al mes*</span>
              {compare(m) && <span className="model-small">{compare(m)}</span>}
            </span>
          </button>
        ))}
      </div>
      {models.length > 0 && <p className="muted small">* Aproximat, amb {MONTH} preguntes al mes i sense impostos. Una pregunta amb imatges o una resposta molt llarga costa més. Ho cobra AWS, només pel que facis servir.</p>}
    </section>
  );
}
