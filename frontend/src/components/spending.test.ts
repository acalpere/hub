import { expect, test } from "vitest";
import { spendingText } from "./spending";

test("diu els euros i quan acaba el període", () => {
  const text = spendingText({ euros: 3.4249, since: "2026-12-01", until: "2026-12-31", complete: true, per_question: 0.0534 });
  expect(text.spent).toBe("3,42 € gastats");
  expect(text.each).toBe("5,3 cts per consulta");
  expect(text.until).toBe("fins al 31 de desembre");
  expect(text.about).toContain("Des del començament del mes");
});

test("si falta el principi del mes, diu des de quan es compta", () => {
  const text = spendingText({ euros: 0, since: "2026-12-25", until: "2026-12-31", complete: false, per_question: null });
  expect(text.about).toContain("Comptat des del 25 de desembre");
  expect(text.each).toBe(""); // encara no hi ha cap consulta
});
