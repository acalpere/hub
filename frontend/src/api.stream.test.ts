import { afterEach, describe, expect, it, vi } from "vitest";
import { streamTutor } from "./api";

function reply(chunks: string[], init: ResponseInit = {}) {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(c) { chunks.forEach((x) => c.enqueue(enc.encode(x))); c.close(); },
  });
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(body, init));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
afterEach(() => vi.unstubAllGlobals());

describe("streamTutor", () => {
  it("ensenya el text que va arribant, encara que una línia vingui partida", async () => {
    const fetch = reply(['{"t":" Ho', 'la"}\n{"t":" m', 'ón"}\n', '{"done":true}\n']);
    const seen: string[] = [];
    expect(await streamTutor("gci", { question: "è" }, (t) => seen.push(t))).toBe("Hola món");
    expect(seen).toEqual(["Hola", "Hola món"]);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe("/api/v1/gci/tutor/stream");
    // sha256 de {"question":"è"}: CloudFront el necessita per signar la petició
    expect((init.headers as Record<string, string>)["x-amz-content-sha256"]).toMatch(/^[0-9a-f]{64}$/);
  });
  it("torna null si es talla, si falla a mitges o si la infraestructura no hi arriba", async () => {
    reply(['{"t":"Hola"}\n']);
    expect(await streamTutor("aws", {}, () => undefined)).toBeNull();
    reply(['{"t":"Hola"}\n{"error":"no"}\n']);
    expect(await streamTutor("aws", {}, () => undefined)).toBeNull();
    reply(['{"Message":"Forbidden"}'], { status: 403 });
    expect(await streamTutor("aws", {}, () => undefined)).toBeNull();
    reply(["<html>"], { status: 502 });
    expect(await streamTutor("aws", {}, () => undefined)).toBeNull();
  });
  it("un error de l'aplicació s'ensenya tal com és", async () => {
    reply(['{"error":"Cal iniciar sessió"}'], { status: 401 });
    await expect(streamTutor("tfm", {}, () => undefined)).rejects.toThrow("Cal iniciar sessió");
  });
});
