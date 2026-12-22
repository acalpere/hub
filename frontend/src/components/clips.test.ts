import { describe, expect, it } from "vitest";
import { cropsFor, withClips } from "./clips";

const user = (images?: string[]) => ({ role: "user", images });
const reply = { role: "assistant" };

describe("retalls que acompanyen una pregunta", () => {
  it("els seus passen davant dels d'abans", () => {
    expect(cropsFor([user(["vell"]), reply], ["nou"])).toEqual({ images: ["nou"], again: false });
  });
  it("una continuació torna a portar l'últim retall", () => {
    expect(cropsFor([user(["a"]), reply, user(["b"]), reply, user(), reply])).toEqual({ images: ["b"], again: true });
  });
  it("si ara s'adjunta una figura, el retall d'abans ja no hi va", () => {
    const look = { text: "", figures: ["f.png"] };
    expect(cropsFor([user(["a"]), reply], [], look).images).toEqual([]);
    expect(cropsFor([user(["a"]), reply, { role: "user", look }, reply]).images).toEqual([]);
  });
  it("al cap de tres preguntes ja no hi va", () => {
    expect(cropsFor([user(["a"]), reply, user(), reply, user(), reply, user(), reply])).toEqual({ images: [], again: false });
  });
});

describe("com es veu una pregunta amb imatges", () => {
  const crop = { kind: "crop" as const, text: "", image: "data:image/png;base64,AAA", label: "Figura 1.1" };
  it("sense pregunta escrita, només la imatge", () => {
    const r = withClips("", [crop], "Explica", "");
    expect(r.look).toEqual({ text: "", figures: [] });
    expect(r.images).toEqual(["AAA"]);
  });
  it("es conserva el que has escrit i el text seleccionat", () => {
    const figure = { kind: "figure" as const, id: "1.1", caption: "Figura 1.1", file: "f.png" };
    expect(withClips("Què és?", [figure, { kind: "text", text: "hola" }], "Explica", "").look).toEqual({ text: "Què és?\n📎 «hola»", figures: ["f.png"] });
  });
  it("només text: com sempre", () => {
    expect(withClips("", [{ kind: "text", text: "hola" }], "Explica", "").look).toBeUndefined();
  });
});
