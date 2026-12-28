import { expect, test } from "vitest";
import { spendingParts, spendingText } from "./spending";

const base = { shown: true, parts: { chat: 0.46, generated: 0.7, voice: 0, before: 5.14 } };

test("diu els euros i quan acaba el període", () => {
  const text = spendingText({ ...base, euros: 3.4249, since: "2026-12-01", until: "2026-12-31", complete: true, questions: 12, questions_since: "2026-12-25", per_question: 0.0534 });
  expect(text.spent).toBe("3,42 € gastats");
  expect(text.each).toBe("12 consultes a 5,3 cts");
  expect(text.about).toContain("Les consultes es compten des del 25 de desembre");
  expect(text.until).toBe("fins al 31 de desembre");
  expect(text.about).toContain("Des del començament del mes");
});

test("si falta el principi del mes, diu des de quan es compta", () => {
  const text = spendingText({ ...base, euros: 0, since: "2026-12-25", until: "2026-12-31", complete: false, questions: 0, questions_since: "2026-12-01", per_question: null });
  expect(text.about).toContain("Comptat des del 25 de desembre");
  expect(text.each).toBe("0 consultes"); // encara no se sap què costen
  expect(text.about).not.toContain("Les consultes es compten");
});

test("reparteix la despesa i calla les parts sense cost", () => {
  expect(spendingParts({ ...base, euros: 6.3, since: "2026-12-01", until: "2026-12-31", complete: true, questions: 4, questions_since: "2026-12-25", per_question: 0.115 }))
    .toBe("Xat: 0,46 € · Tests, fitxes, explicacions i revisió de la memòria: 0,70 € · Abans que l'app ho comptés, sense detall: 5,14 €");
});
