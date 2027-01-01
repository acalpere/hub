// Copia la interfície del paquet poemes/ a frontend/public/apps/poemes i hi posa la configuració
// del hub (API sota /api/v1/poemes, sessió del hub). El resultat no es versiona (.gitignore).
// Si poemes/ es separa del repositori, indica on és amb POEMES_UI_DIR.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = process.env.POEMES_UI_DIR ?? resolve(root, "poemes/src/motfinal/adapters/web/ui");
const target = resolve(root, "frontend/public/apps/poemes");

if (!existsSync(source)) {
  console.warn(`sync-poemes-ui: no trobo ${source}; s'omet.`);
  process.exit(0);
}
// Es buida el contingut però no la carpeta: així el servidor de desenvolupament (Vite) no perd de vista els fitxers.
mkdirSync(target, { recursive: true });
for (const name of readdirSync(target)) rmSync(resolve(target, name), { recursive: true, force: true });
cpSync(source, target, { recursive: true });
// Icona del hub a la còpia incrustada (el paquet independent no en porta).
const page = resolve(target, "index.html");
// El script és inline (així mai no queda una còpia antiga a la memòria cau del navegador).
const THEME_JS = `(function () {
  function read() {
    try { var t = window.parent !== window && window.parent.document.documentElement.dataset.theme; if (t === "light" || t === "dark") return t; } catch (e) { /* altre origen */ }
    try { return localStorage.getItem("site-theme") === "light" ? "light" : "dark"; } catch (e) { return "dark"; }
  }
  function apply() { document.documentElement.dataset.theme = read(); }
  apply();
  window.addEventListener("storage", apply);
})();`;
// Mode fosc/clar del hub (localStorage «site-theme», mateix origen): theme.js posa data-theme i theme.css el pinta.
writeFileSync(
  page,
  readFileSync(page, "utf8").replace(
    "</head>",
    `  <link rel="icon" type="image/png" sizes="64x64" href="/favicon-64.png">\n    <script>${THEME_JS}</script>\n    <link rel="stylesheet" href="theme.css?v=${Date.now()}">\n  </head>`,
  ),
);
writeFileSync(
  resolve(target, "theme.css"),
  `/* Generat per scripts/sync-poemes-ui.mjs: no editar. */
:root[data-theme="dark"] {
  --ink: #f3e6d0; --muted: #a99a85; --paper: #0b0a09; --card: #121110; --accent: #e0aa60; --accent-soft: #1e1d1c;
  --action: #c98f4e; --action-dark: #dca565; --line: #2c2a29; --sage: #a99a85;
  color-scheme: dark;
}
:root[data-theme="dark"] button { color: #11100f; }
:root[data-theme="dark"] .synonyms-main, :root[data-theme="dark"] .secondary, :root[data-theme="dark"] .secondary-small,
:root[data-theme="dark"] .mode-toggle, :root[data-theme="dark"] .mic-button { color: #e0aa60; border-color: #474543; background: transparent; }
:root[data-theme="dark"] .synonyms-main:hover, :root[data-theme="dark"] .secondary-small:hover, :root[data-theme="dark"] .mode-toggle:hover,
:root[data-theme="dark"] .mic-button:hover { color: #11100f; background: #c98f4e; }
:root[data-theme="dark"] .view-mode, :root[data-theme="dark"] .segmented { background: #111010; border-color: #2c2a29; }
:root[data-theme="dark"] .view-mode input:checked + span, :root[data-theme="dark"] .segmented input:checked + span { background: #1e1d1c; color: #f3e6d0; box-shadow: none; }
:root[data-theme="dark"] .badge, :root[data-theme="dark"] .synonym-list li, :root[data-theme="dark"] .word-dialog-content ul li { background: #1e1d1c; color: #e0aa60; }
:root[data-theme="dark"] .badge.finished { background: #2c2a29; color: #e8c99a; }
:root[data-theme="dark"] .badge.published { background: #c98f4e; color: #11100f; }
:root[data-theme="dark"] .poem-list button.poem-item:hover, :root[data-theme="dark"] .poem-list button.poem-item.current, :root[data-theme="dark"] .dialog-close:hover { background: #1e1d1c; }
:root[data-theme="dark"] .synonym-list li:has(.synonym-link):hover, :root[data-theme="dark"] .word-dialog-content ul li:has(.synonym-link):hover { background: #2c2a29; }
:root[data-theme="dark"] .notice.error { background: #2e1512; color: #f0a99f; }
:root[data-theme="dark"] .word-chip { border-color: #2c2a29; }
:root[data-theme="dark"] .reference-field > span { color: #e0aa60; }
:root[data-theme="dark"] dialog::backdrop { background: rgba(0, 0, 0, .6); }
:root[data-theme="dark"] .hub-home { background: rgba(21, 20, 20, .92); }
.reference-field > span { font-size: 1rem; }
:root[data-theme="dark"] .poem-list button.poem-item { color: #f3e6d0; }
:root[data-theme="dark"] .dialog-close { color: #a99a85; }
:root[data-theme="dark"] .dialog-close:hover { color: #f3e6d0; }
:root[data-theme="dark"] .poem-body { background: transparent; }
:root[data-theme="dark"] .poem-marks i { background: rgba(255, 238, 0, .3); }
:root[data-theme="dark"] .poem-gutter li.marked { color: #0d0d0d; background: rgba(255, 238, 0, .7); }
:root[data-theme="dark"] .marking .poem-gutter li[data-verse]:hover { background: rgba(255, 238, 0, .22); color: #f3e6d0; }
:root[data-theme="dark"] .mark-toggle { color: #a99a85; background: transparent; }
:root[data-theme="dark"] .mark-toggle:hover { color: #f3e6d0; }
:root[data-theme="dark"] .mark-toggle[aria-pressed="true"] { color: #0d0d0d; background: #ffe94d; border-color: #ffe94d; }
:root[data-theme="dark"] .word-badge { color: #fff; border-color: #0e0e0d; }
:root[data-theme="dark"] .poem-gutter { color: #8a7352; background: #111010; border-right-color: #232221; }
:root[data-theme="dark"] .poem-title::placeholder, :root[data-theme="dark"] .poem-body::placeholder { color: #6b5a45; }
:root[data-theme="dark"] textarea, :root[data-theme="dark"] select, :root[data-theme="dark"] .segmented,
:root[data-theme="dark"] .definition-option .checkmark, :root[data-theme="dark"] .hub-home { background: #151414; color: var(--ink); }
:root[data-theme="dark"] .segmented input:checked + span { background: #1e1d1c; color: #f3e6d0; border-color: #2c2a29; }
:root[data-theme="dark"] input { border-bottom-color: #6b5a45; }
:root[data-theme="dark"] .poem-editor, :root[data-theme="dark"] .status-field select, :root[data-theme="dark"] .view-mode input:checked + span { background: #151414; color: #f3e6d0; }
:root[data-theme="dark"] .mode-toggle[aria-pressed="true"], :root[data-theme="dark"] .badge.published { color: #11100f; background: #c98f4e; border-color: #c98f4e; }
/* Estil «Fil d'or»: res arrodonit; el botó principal daurat pla i la resta amb vora daurada fina */
:root[data-theme="dark"] button { border-radius: 0; letter-spacing: .02em; transition: background .18s ease, border-color .18s ease, color .18s ease, box-shadow .18s ease, filter .18s ease; }
:root[data-theme="dark"] button:hover { transform: none; }
:root[data-theme="dark"] #save-poem, :root[data-theme="dark"] .form-buttons button[type="submit"], :root[data-theme="dark"] .login-card button[type="submit"] {
  padding: 10px 20px; color: #120d06; background: #d9a960; border: 1px solid #d9a960; box-shadow: none;
}
:root[data-theme="dark"] #save-poem:hover, :root[data-theme="dark"] .form-buttons button[type="submit"]:hover, :root[data-theme="dark"] .login-card button[type="submit"]:hover { background: #e6b874; border-color: #e6b874; filter: none; box-shadow: none; }
:root[data-theme="dark"] .secondary, :root[data-theme="dark"] .secondary-small, :root[data-theme="dark"] .mode-toggle, :root[data-theme="dark"] .mic-button,
:root[data-theme="dark"] .recite-button, :root[data-theme="dark"] .poem-play, :root[data-theme="dark"] .synonyms-main {
  color: #e7c48b; background: transparent; border: 1px solid rgba(224, 170, 96, .45);
}
:root[data-theme="dark"] .secondary:hover, :root[data-theme="dark"] .secondary-small:hover, :root[data-theme="dark"] .mode-toggle:hover, :root[data-theme="dark"] .mic-button:hover,
:root[data-theme="dark"] .recite-button:hover, :root[data-theme="dark"] .poem-play:hover, :root[data-theme="dark"] .synonyms-main:hover {
  color: #f3dcb0; background: rgba(224, 170, 96, .08); border-color: #d9a960;
}
:root[data-theme="dark"] .mode-toggle[aria-pressed="true"] { color: #120d06; background: #d9a960; border-color: #d9a960; }
:root[data-theme="dark"] .mic-button[aria-pressed="true"], :root[data-theme="dark"] .recite-button.on { color: #fff; background: #d93025; border-color: #d93025; }
:root[data-theme="dark"] .recite-button.on svg { color: #fff; }
:root[data-theme="dark"] .poem-mic { background: #151414; }
:root[data-theme="dark"] .poem-play.playing { color: #11100f; background: #e0aa60; border-color: #e0aa60; }
:root[data-theme="dark"] .status-field select { border-radius: 0; padding: 8px 14px; border-color: rgba(224, 170, 96, .26); }
:root[data-theme="dark"] .recitation { border-color: #2c2a29; background: rgba(255, 240, 215, .02); }
:root[data-theme="dark"] .voice-meter { background: rgba(217, 48, 37, .12); }
:root[data-theme="dark"] :is(.recitation-toggle, .recitation-toggle:hover) { color: #a99a85; background: transparent; border: 0; box-shadow: none; }
:root[data-theme="dark"] .recitation-toggle:hover, :root[data-theme="dark"] .recitation-toggle[aria-expanded="true"] { color: #ecc98f; }
/* La paraula d'exemple de «Paraula de referència» és només una pista: pàl·lida, sense negreta */
:root[data-theme="dark"] #word::placeholder { color: rgba(243, 230, 208, .24); }
:root[data-theme="dark"] .hub-home { background: rgba(12, 12, 12, .92); }
/* «Fil d'or»: finestres de carbó neutre amb vora daurada fina, camps amb línia a sota */
:root[data-theme="dark"] .poem-card, :root[data-theme="dark"] .search-card, :root[data-theme="dark"] dialog, :root[data-theme="dark"] .word-card { background: #121110; border-color: rgba(224, 170, 96, .22); box-shadow: none; }
:root[data-theme="dark"] .poem-editor { background: rgba(255, 255, 255, .015); border-color: rgba(224, 170, 96, .28); }
:root[data-theme="dark"] .poem-gutter { background: transparent; border-right-color: rgba(224, 170, 96, .16); }
:root[data-theme="dark"] .status-field select, :root[data-theme="dark"] select { background: transparent; border: 0; border-bottom: 1px solid rgba(224, 170, 96, .45); padding-left: 2px; }
:root[data-theme="dark"] select option { background: #121110; }
:root[data-theme="dark"] .poem-mic { background: #121110; }
:root[data-theme="dark"] input { border-bottom-color: rgba(224, 170, 96, .45); }
:root[data-theme="dark"] .recitation { border-color: rgba(224, 170, 96, .22); }
/* Incrustat al hub: fons transparent perquè es vegin la lluna i les estrelles del hub, com a la resta de la web */
html, body { background: transparent !important; }
:root[data-theme="dark"] .poem-delete { color: #a99a85; background: transparent; border: 0; }
/* Poema de referència en blau pissarra (discret, sobre el fons fosc) */
:root[data-theme="dark"] .reference-card { border-color: rgba(143, 163, 191, .28); }
:root[data-theme="dark"] .reference-card .eyebrow, :root[data-theme="dark"] .reference-toggle[aria-pressed="true"], :root[data-theme="dark"] .reference-toggle:hover { color: #a9bad2; border-color: rgba(143, 163, 191, .55); }
:root[data-theme="dark"] .reference-toggle { color: #a99a85; background: transparent; border-color: rgba(224, 170, 96, .22); }
:root[data-theme="dark"] .badge.reference { background: #1a1e25; color: #a9bad2; }
:root[data-theme="dark"] .reference-delete { color: #d39a8c; background: transparent; border: 0; }
:root[data-theme="dark"] .reference-delete:hover { color: #ee9a86; }
:root[data-theme="dark"] .reference-close { color: #a99a85; background: transparent; border: 0; }
:root[data-theme="dark"] .manage-references { color: #a99a85; background: transparent; border: 0; border-bottom: 1px solid transparent; }
:root[data-theme="dark"] .manage-references:hover { color: #a9bad2; border-bottom-color: rgba(143, 163, 191, .55); }
:root[data-theme="dark"] .reference-pick { color: #a9bad2; background: transparent; border: 1px solid rgba(143, 163, 191, .4); }
:root[data-theme="dark"] .reference-pick:hover { border-color: rgba(143, 163, 191, .8); }
:root[data-theme="dark"] .reference-author { color: #c9b89c; background: transparent; border-bottom-color: rgba(224, 170, 96, .3); }
:root[data-theme="dark"] .references-filters select { background: #121110; color: #f3e6d0; }
:root[data-theme="dark"] .ref-item { color: #f3e6d0; background: transparent; }
:root[data-theme="dark"] .ref-item:hover { background: #1a1918; }
:root[data-theme="dark"] .badge.free { background: #1a1e25; color: #a9bad2; }
:root[data-theme="dark"] .badge.used { background: #241f19; color: #c9a878; }
:root[data-theme="dark"] .references-list, :root[data-theme="dark"] .ref-row { border-color: rgba(224, 170, 96, .14); }
:root[data-theme="dark"] .poem-delete:hover { color: #ee9a86; background: rgba(238, 154, 134, .1); }
:root[data-theme="dark"] .poem-confirm-yes { color: #fff; background: #b8432f; border: 0; box-shadow: none; }
:root[data-theme="dark"] .poem-confirm-no { color: #a99a85; background: transparent; border: 1px solid #2c2a29; }
/* Sinònims que es poden clicar: botó groc amb lletra negra (les locucions, que no es cliquen, queden fosques amb lletra daurada) */
:root[data-theme="dark"] .synonym-list li:has(.synonym-link), :root[data-theme="dark"] .word-dialog-content ul li:has(.synonym-link) { color: #120d06; background: #d9a960; }
:root[data-theme="dark"] .synonym-list li:has(.synonym-link):hover, :root[data-theme="dark"] .word-dialog-content ul li:has(.synonym-link):hover { background: #e6b874; }
:root[data-theme="dark"] .synonym-link, :root[data-theme="dark"] .synonym-link:hover { color: #120d06; }
/* Ortografia: la correcció triada, daurada; la resta, amb vora fina */
:root[data-theme="dark"] .spell-option { color: #f3e6d0; background: transparent; border-color: rgba(224, 170, 96, .3); }
:root[data-theme="dark"] .spell-option:hover { background: rgba(224, 170, 96, .08); }
:root[data-theme="dark"] .spell-option[aria-pressed="true"] { color: #120d06; background: #d9a960; border-color: #d9a960; }
:root[data-theme="dark"] :is(.spell-ignore, .spell-cancel) { color: #a99a85; background: transparent; border: 0; }
:root[data-theme="dark"] :is(.spell-ignore, .spell-cancel):hover { color: #f3e6d0; }
/* Versos / Text lligat */
:root[data-theme="dark"] .poem-format { border-color: rgba(224, 170, 96, .28); }
:root[data-theme="dark"] .poem-format button { color: #a99a85; background: transparent; border: 0; }
:root[data-theme="dark"] .poem-format button:hover { color: #f3e6d0; }
:root[data-theme="dark"] .poem-format button[aria-pressed="true"] { color: #120d06; background: #d9a960; }
:root[data-theme="dark"] .badge.prose { color: #a99a85; background: transparent; border-color: rgba(224, 170, 96, .28); }
:root[data-theme="dark"] .prose .search-pane { background: #121110; border-color: rgba(224, 170, 96, .22); }
:root[data-theme="dark"] .prose .search-pane > .search-card { border-color: rgba(224, 170, 96, .16); }
:root[data-theme="dark"] .prose .search-pane > .results { background: #121110; border-color: rgba(224, 170, 96, .22); }
/* «Desar» en el verd claret del hub (--btn) */
:root[data-theme="dark"] :is(#save-poem, #reference-save, #ref-edit-save, #spell-fix) { color: #153d27; background: #a6d8b8; border-color: #a6d8b8; }
:root[data-theme="dark"] :is(#save-poem, #reference-save, #ref-edit-save, #spell-fix):hover { background: #b9e3c8; border-color: #b9e3c8; }
`,
);
writeFileSync(
  resolve(target, "config.js"),
  `// Generat per scripts/sync-poemes-ui.mjs: no editar.
window.MOTFINAL = {
  api: "/api/v1/poemes",
  csrf: "acalpere",
  auth: "host",
  loginUrl: "/login",
  homeUrl: "/",
  spell: "spell-engine.js", // corrector ortogràfic del hub (frontend/src/spell.ts)
  dictation: "/api/v1/speech/dictat", // dictat amb Amazon Transcribe (si no hi és, el del navegador)
};
`,
);
// Corrector ortogràfic: el mateix que fa servir Cyrano (Hunspell + diccionari de Softcatalà), empaquetat per a aquesta
// pàgina sense React. esbuild ja ve amb Vite. Només es baixa quan es verifica un text.
const { buildSync } = createRequire(resolve(root, "frontend/package.json"))("esbuild");
buildSync({
  entryPoints: [resolve(root, "frontend/src/spell.ts")],
  outfile: resolve(target, "spell-engine.js"),
  bundle: true,
  minify: true,
  format: "iife",
  globalName: "PoemSpell",
  platform: "browser",
  mainFields: ["browser", "main"], // la versió ESM de hunspell-asm crida mòduls CommonJS com si fossin funcions i peta amb esbuild
  logLevel: "error",
});
console.log(`sync-poemes-ui: ${target}`);
