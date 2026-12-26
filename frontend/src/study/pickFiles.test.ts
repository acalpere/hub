import { describe, expect, it } from "vitest";
import { fromDrop, sortOut } from "./pickFiles";

const file = (name: string) => new File(["x"], name);
const asEntry = (name: string, inside?: unknown[]) => inside
  ? { name, isFile: false, createReader: () => { const lots = [inside.slice(0, 1), inside.slice(1), []]; return { readEntries: (done: (e: unknown[]) => void) => done(lots.shift() ?? []) }; } }
  : { name, isFile: true, file: (done: (f: File) => void) => done(file(name)) };
const drop = (...entries: unknown[]) => ({ items: entries.map((e) => ({ webkitGetAsEntry: () => e })), files: [] }) as unknown as DataTransfer;

describe("arrossegar documents", () => {
  it("entra a les carpetes, encara que el navegador les doni a trossos", async () => {
    const picked = await fromDrop(drop(asEntry("solt.pdf"), asEntry("OBS", [asEntry("a.pdf"), asEntry("Tema 2", [asEntry("b.docx")]), asEntry("c.md")])));
    expect(picked.map((p) => p.path)).toEqual(["solt.pdf", "OBS/a.pdf", "OBS/Tema 2/b.docx", "OBS/c.md"]);
  });

  it("aparta el que no es pot llegir i no diu res dels fitxers amagats", () => {
    const { files, skipped } = sortOut(["OBS/A.PDF", "OBS/foto.jpg", "OBS/.DS_Store", "OBS/~$A.docx", "OBS/.git/x.md"].map((path) => ({ path, file: file(path.split("/").pop()!) })));
    expect(files.map((f) => f.name)).toEqual(["A.PDF"]);
    expect(skipped).toEqual(["OBS/foto.jpg"]);
  });

  it("dos fitxers amb el mateix nom no es trepitgen", () => {
    const { files } = sortOut(["OBS/T1/Resum.pdf", "OBS/T2/resum.pdf", "OBS/T2/altre.pdf"].map((path) => ({ path, file: file(path.split("/").pop()!) })));
    expect(files.map((f) => f.name)).toEqual(["altre.pdf", "OBS/T1/Resum.pdf", "OBS/T2/resum.pdf"]);
  });
});
