/** Simulacre Professional (AWS Certified Solutions Architect - Professional, SAP-C02). */

export type ExamDomainKey = "org" | "nova" | "millora" | "migracio";

export interface ExamDomain { key: ExamDomainKey; name: string; short: string; weight: number }

// Pesos de la guia oficial de l'examen SAP-C02 (han de coincidir amb EXAM_DOMAINS del servidor).
export const EXAM_DOMAINS: ExamDomain[] = [
  { key: "org", name: "Disseny per a organitzacions complexes", short: "Organitzacions complexes", weight: 26 },
  { key: "nova", name: "Disseny de solucions noves", short: "Solucions noves", weight: 29 },
  { key: "millora", name: "Millora contínua de solucions existents", short: "Millora contínua", weight: 25 },
  { key: "migracio", name: "Migració i modernització", short: "Migració", weight: 20 },
];

export const examDomain = (key: string) => EXAM_DOMAINS.find((d) => d.key === key) ?? EXAM_DOMAINS[0]!;

/** L'examen real: 75 preguntes en 180 minuts (2 min 24 s per pregunta). */
export const EXAM_QUESTIONS = 75;
export const SECONDS_PER_QUESTION = (180 * 60) / EXAM_QUESTIONS;

/** Quantes preguntes de cada domini (pel pes oficial, amb el residu més gran) i en ordre barrejat. */
export function examPlan(total: number, random: () => number = Math.random): ExamDomainKey[] {
  const exact = EXAM_DOMAINS.map((d) => (d.weight / 100) * total);
  const counts = exact.map(Math.floor);
  const order = exact.map((value, i) => [value - Math.floor(value), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0; counts.reduce((a, b) => a + b, 0) < total; k++) counts[order[k % order.length]![1]]! += 1;
  const plan = EXAM_DOMAINS.flatMap((d, i) => Array<ExamDomainKey>(counts[i]!).fill(d.key));
  for (let i = plan.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [plan[i], plan[j]] = [plan[j]!, plan[i]!];
  }
  return plan;
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m}:${String(r).padStart(2, "0")}`;
}
