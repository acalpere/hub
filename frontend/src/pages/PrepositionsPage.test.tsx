// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { api, type PrepositionsGuide } from "../api";
import { GuideText } from "../components/GuideText";
import { glossaryOf } from "../glossary/store";
import { PrepositionsTest } from "./PrepositionsPage";

afterEach(cleanup);

const guide: PrepositionsGuide = {
  title: "Prova",
  rules: [],
  sections: [{ number: 7, title: "Res", text: "" }],
  translations: [],
  questions: [
    { text: "The meeting starts ___ 9:15.", answer: "at", why: "hora", section: 7 },
    { text: "I'll call ___ you tomorrow.", answer: "res", why: "trucar a = call", section: 7 },
  ],
};

it("el test diu per què, compta les encertades i deixa repetir només les fallades", async () => {
  vi.spyOn(api, "prepositions").mockResolvedValue(guide);
  const { container } = render(<MemoryRouter><PrepositionsTest /></MemoryRouter>);
  await screen.findByText("1 de 2");
  for (let i = 0; i < 2; i++) {
    fireEvent.click(screen.getByRole("button", { name: "at" })); // encerta la de l'hora i falla l'altra
    if (container.querySelector(".pv-ask")!.textContent!.includes("call")) {
      expect(container.querySelector(".pv-ask")!.textContent).toBe("I'll call you tomorrow.");
      expect(screen.getByText("Aquí no hi va res")).toBeTruthy();
    }
    fireEvent.click(screen.getByRole("button", { name: /Següent|Resultat/ }));
  }
  expect(screen.getByText("1 de 2 bé")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Repeteix les que has fallat" }));
  expect(screen.getByText("1 de 1")).toBeTruthy();
});

it("el document es pinta amb taules, llistes i les preposicions marcades, també dins d'una negreta", () => {
  const { container } = render(<GuideText text={"### Títol\n\n- **arrive [in]** + ciutat\n\n| Quan | Exemple |\n|---|---|\n| Hora | [at] six |"} />);
  expect(container.querySelector("strong .pv-mark")?.textContent).toBe("in");
  expect(container.querySelectorAll("tbody td")).toHaveLength(2);
  expect(container.textContent).not.toMatch(/[*|[\]]/);
});

it("cada apartat d'anglès té el seu glossari", () => {
  expect(glossaryOf("/angles/preposicions/7")).toBe("prepositions");
  expect(glossaryOf("/phrasal/llista")).toBe("phrasal");
});
