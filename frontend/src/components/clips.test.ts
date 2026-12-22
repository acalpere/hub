import { describe, expect, it } from "vitest";
import { cropsFor } from "./clips";

const user = (images?: string[]) => ({ role: "user", images });
const reply = { role: "assistant" };

describe("retalls que acompanyen una pregunta", () => {
  it("els seus passen davant dels d'abans", () => {
    expect(cropsFor([user(["vell"]), reply], ["nou"])).toEqual({ images: ["nou"], again: false });
  });
  it("una continuació torna a portar l'últim retall", () => {
    expect(cropsFor([user(["a"]), reply, user(["b"]), reply, user(), reply])).toEqual({ images: ["b"], again: true });
  });
  it("al cap de tres preguntes ja no hi va", () => {
    expect(cropsFor([user(["a"]), reply, user(), reply, user(), reply, user(), reply])).toEqual({ images: [], again: false });
  });
});
