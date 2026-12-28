// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { User } from "../api";
import { QuickMenu } from "./QuickMenu";

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  window.history.replaceState(null, "", "/");
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const open = (role: string) =>
  render(
    <MemoryRouter>
      <QuickMenu user={{ id: 1, username: "pere", role } as User} hasCyrano hasPoemes onLogout={() => undefined} />
    </MemoryRouter>,
  );
const learn = () => screen.getByRole("button", { name: "Aprendre" });
const expanded = () => learn().getAttribute("aria-expanded");

it("les apps d'estudi són dins d'«Aprendre» i no al primer nivell", () => {
  const { container } = open("admin");
  const top = [...container.querySelectorAll(".quick-item")].map((e) => e.textContent).reverse();
  expect(top).toEqual(["Hub", "Cyrano", "Poemes", "Aprendre", "Gestió"]);
  const sub = within(screen.getByRole("group", { name: "Aprendre" })).getAllByRole("link").map((e) => e.getAttribute("href"));
  expect(sub).toEqual(["/aws", "/gci", "/tfm", "/angles", "/phrasal", "/angles/preposicions"]);
});

it("qui no és administrador no veu «Aprendre»", () => {
  open("germa");
  expect(screen.queryByRole("button", { name: "Aprendre" })).toBeNull();
});

it("amb el dit s'obre i es plega prement", async () => {
  open("admin");
  const user = userEvent.setup();
  await user.pointer({ keys: "[TouchA]", target: learn() });
  expect(expanded()).toBe("true");
  await user.pointer({ keys: "[TouchA]", target: learn() });
  expect(expanded()).toBe("false");
});

it("amb el ratolí s'obre en passar-hi, i clicar-hi no el plega", async () => {
  open("admin");
  const user = userEvent.setup();
  await user.hover(learn());
  expect(expanded()).toBe("true");
  await user.click(learn());
  expect(expanded()).toBe("true");
});

it("Esc plega primer el submenú i després el menú", () => {
  const { container } = open("admin");
  fireEvent.click(learn());
  expect(expanded()).toBe("true");
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(expanded()).toBe("false");
  expect(container.querySelector(".quick.open")).toBeTruthy();
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(container.querySelector(".quick.open")).toBeNull();
});
