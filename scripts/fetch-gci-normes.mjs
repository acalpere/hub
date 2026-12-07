// Descarrega els textos oficials de la normativa GSI (BOE i EUR-Lex) i els desa com a JSON a
// frontend/public/gci/normes/, perquè la web els pugui mostrar en una finestra, sense sortir-ne.
//
//   node scripts/fetch-gci-normes.mjs            només les que falten o tenen més de 30 dies
//   node scripts/fetch-gci-normes.mjs --force    totes de nou
//   node scripts/fetch-gci-normes.mjs lpac ens   només aquestes
//
// Mai no fa fallar el build: si no hi ha xarxa, avisa i deixa els fitxers que ja hi hagi.
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseBoeConsolidated, parseEurLex } from "./gci-normes-parse.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const catalog = JSON.parse(await readFile(resolve(root, "frontend/src/gci/normes.json"), "utf8"));
const outDir = resolve(root, "frontend/public/gci/normes");
const MAX_AGE_MS = 30 * 24 * 3600 * 1000;
const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((arg) => !arg.startsWith("--"));

function sourceUrl(law) {
  return law.source === "boe"
    ? `https://www.boe.es/buscar/act.php?id=${law.id}`
    : `https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:${law.id}`;
}

async function get(url, accept) {
  const response = await fetch(url, {
    headers: { Accept: accept, "User-Agent": "acalpere-estudi/1.0 (consulta personal de normativa)" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} a ${url}`);
  return response.text();
}

async function download(law) {
  if (law.source === "boe") {
    const xml = await get(`https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/${law.id}/texto`, "application/xml");
    return parseBoeConsolidated(xml);
  }
  const html = await get(`https://eur-lex.europa.eu/legal-content/ES/TXT/HTML/?uri=CELEX:${law.id}`, "text/html");
  return parseEurLex(html);
}

async function fresh(file) {
  try { return Date.now() - (await stat(file)).mtimeMs < MAX_AGE_MS; } catch { return false; }
}

await mkdir(outDir, { recursive: true });
let ok = 0;
let skipped = 0;
const failed = [];
for (const law of catalog) {
  if (only.length && !only.includes(law.slug)) continue;
  const file = resolve(outDir, `${law.slug}.json`);
  if (!force && !only.length && await fresh(file)) { skipped++; continue; }
  try {
    const blocks = await download(law);
    const articles = blocks.filter((block) => block.kind === "article").length;
    if (articles < 3) throw new Error(`només ${articles} articles reconeguts: el format ha canviat o la font ha retornat una altra pàgina`);
    await writeFile(file, JSON.stringify({ slug: law.slug, title: law.title, short: law.short, url: sourceUrl(law), fetchedAt: new Date().toISOString(), blocks }));
    console.log(`  ✓ ${law.short.padEnd(14)} ${articles} articles`);
    ok++;
  } catch (error) {
    failed.push(law.slug);
    console.warn(`  ✗ ${law.short.padEnd(14)} ${error.message}`);
  }
}
console.log(`Normativa GSI: ${ok} descarregades, ${skipped} ja al dia${failed.length ? `, ${failed.length} amb error (${failed.join(", ")})` : ""}.`);
