import type { StudySpending } from "../api";

const euros = (n: number) => `${n.toLocaleString("ca-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
// Migdia: així la data no canvia de dia en cap zona horària d'aquí.
const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("ca-ES", { day: "numeric", month: "long" });

const cents = (n: number) => `${(n * 100).toLocaleString("ca-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} cts per consulta`;

/** Les línies del racó de l'assistent i, a `about`, què s'hi compta (si falta el principi del mes, des de quan). */
export function spendingText(s: StudySpending): { spent: string; each: string; until: string; about: string } {
  return {
    spent: `${euros(s.euros)} gastats`,
    each: s.per_question === null ? "" : cents(s.per_question),
    until: `fins al ${day(s.until)}`,
    about: `${s.complete ? "Des del començament del mes" : `Comptat des del ${day(s.since)}`}, tots els assistents d'estudi junts: respostes i veu, amb l'IVA inclòs. El preu per consulta és la mitjana real dels últims 30 dies amb el model que respon. El període de facturació d'AWS acaba el ${day(s.until)}. És un càlcul de l'app; la factura pot variar una mica.`,
  };
}
