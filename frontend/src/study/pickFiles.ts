/** Fitxers triats o arrossegats, també de dins de carpetes: què es pot afegir i què no. */
import { ACCEPT } from "./readDocument";

export interface Picked { file: File; path: string }

const READABLE = new Set(ACCEPT.split(","));
const HIDDEN = /(^|\/)(\.|~\$|__MACOSX\/|Thumbs\.db$|desktop\.ini$)/i; // el que hi deixen el sistema i el Word

/** Els d'un botó: si s'ha triat una carpeta, cada fitxer porta el camí. */
export const fromInput = (files: FileList | null): Picked[] =>
  Array.from(files ?? []).map((file) => ({ file, path: file.webkitRelativePath || file.name }));

/** Els que s'han deixat anar. Les entrades s'han de demanar abans de cap espera: després el navegador les buida. */
export async function fromDrop(data: DataTransfer): Promise<Picked[]> {
  const entries = Array.from(data.items ?? []).map((item) => item.webkitGetAsEntry?.()).filter((entry) => !!entry);
  if (!entries.length) return fromInput(data.files);
  return (await Promise.all(entries.map((entry) => walk(entry, "")))).flat();
}

async function walk(entry: FileSystemEntry, folder: string): Promise<Picked[]> {
  const path = folder + entry.name;
  if (entry.isFile) {
    const file = await new Promise<File>((done, fail) => (entry as FileSystemFileEntry).file(done, fail));
    return [{ file, path }];
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const inside: FileSystemEntry[] = [];
  for (;;) { // el navegador els dona de cent en cent
    const some = await new Promise<FileSystemEntry[]>((done, fail) => reader.readEntries(done, fail));
    if (!some.length) break;
    inside.push(...some);
  }
  return (await Promise.all(inside.map((child) => walk(child, `${path}/`)))).flat();
}

/** Separa els que es poden llegir. Dos fitxers amb el mateix nom en carpetes diferents duen la carpeta al nom,
 *  perquè no se substitueixin l'un a l'altre. */
export function sortOut(picked: Picked[]): { files: { file: File; name: string }[]; skipped: string[] } {
  const seen = picked.filter(({ path }) => !HIDDEN.test(path));
  const good = seen.filter(({ path }) => READABLE.has(/\.[^.]+$/.exec(path)?.[0].toLowerCase() ?? ""));
  const times = new Map<string, number>();
  const key = (file: File) => file.name.toLowerCase();
  for (const { file } of good) times.set(key(file), (times.get(key(file)) ?? 0) + 1);
  return {
    files: good
      .map(({ file, path }) => ({ file, name: times.get(key(file))! > 1 ? path : file.name }))
      .sort((a, b) => a.name.localeCompare(b.name, "ca", { numeric: true })),
    skipped: seen.filter((item) => !good.includes(item)).map(({ path }) => path),
  };
}
