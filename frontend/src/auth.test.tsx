// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { api, type User } from "./api";
import { AuthProvider, useAuth } from "./auth";

const PERE = { id: 1, username: "pere", role: "admin" } as User;
let auth: ReturnType<typeof useAuth>;
function Probe() { auth = useAuth(); return <p>{auth.loading ? "…" : auth.expired ? "caducada" : "oberta"}</p>; }

/** Un servidor on `/menu` respon 401 mentre la sessió no és vàlida. */
async function open(user: User) {
  const session = { valid: true };
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith("/auth/me")) return Response.json(user);
    return session.valid ? Response.json([{ id: 7 }]) : Response.json({ error: "Cal iniciar sessió" }, { status: 401 });
  });
  vi.stubGlobal("fetch", fetch);
  render(<AuthProvider><Probe /></AuthProvider>);
  await screen.findByText("oberta");
  return session;
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("si la sessió caduca, demana entrar i després repeteix el que s'havia demanat", async () => {
  const session = await open(PERE);
  session.valid = false;
  const both = Promise.all([api.menu(), api.menu()]);
  await screen.findByText("caducada");
  session.valid = true;
  act(() => auth.completeLogin(PERE));
  expect(await both).toEqual([[{ id: 7 }], [{ id: 7 }]]);
  await screen.findByText("oberta");
});

it("una clau equivocada és un error, no una sessió caducada", async () => {
  const session = await open(PERE);
  session.valid = false;
  await expect(api.login("pere", "x")).rejects.toThrow("Cal iniciar sessió");
  expect(screen.getByText("oberta")).toBeTruthy();
});

it("a qui entra amb l'enllaç del calendari no se li demana cap clau", async () => {
  const session = await open({ ...PERE, calendar_only: true });
  session.valid = false;
  await expect(api.menu()).rejects.toThrow("Cal iniciar sessió");
});
