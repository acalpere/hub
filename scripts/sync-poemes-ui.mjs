// Copia la interfície del paquet poemes/ a frontend/public/apps/poemes i hi posa la configuració
// del hub (API sota /api/v1/poemes, sessió del hub). El resultat no es versiona (.gitignore).
// Si poemes/ es separa del repositori, indica on és amb POEMES_UI_DIR.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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
  --ink: #f3e6d0; --muted: #a99a85; --paper: #0b0a09; --card: #1c140d; --accent: #e0aa60; --accent-soft: #2a1d10;
  --action: #c98f4e; --action-dark: #dca565; --line: #3a2a1b; --sage: #a99a85;
  color-scheme: dark;
}
:root[data-theme="dark"] button { color: #1a0f06; }
:root[data-theme="dark"] .synonyms-main, :root[data-theme="dark"] .secondary, :root[data-theme="dark"] .secondary-small,
:root[data-theme="dark"] .mode-toggle, :root[data-theme="dark"] .mic-button { color: #e0aa60; border-color: #5a4630; background: transparent; }
:root[data-theme="dark"] .synonyms-main:hover, :root[data-theme="dark"] .secondary-small:hover, :root[data-theme="dark"] .mode-toggle:hover,
:root[data-theme="dark"] .mic-button:hover { color: #1a0f06; background: #c98f4e; }
:root[data-theme="dark"] .view-mode, :root[data-theme="dark"] .segmented { background: #17100a; border-color: #3a2a1b; }
:root[data-theme="dark"] .view-mode input:checked + span, :root[data-theme="dark"] .segmented input:checked + span { background: #2a1d10; color: #f3e6d0; box-shadow: none; }
:root[data-theme="dark"] .badge, :root[data-theme="dark"] .synonym-list li, :root[data-theme="dark"] .word-dialog-content ul li { background: #2a1d10; color: #e0aa60; }
:root[data-theme="dark"] .badge.finished { background: #3a2a1b; color: #e8c99a; }
:root[data-theme="dark"] .badge.published { background: #c98f4e; color: #1a0f06; }
:root[data-theme="dark"] .poem-list button.poem-item:hover, :root[data-theme="dark"] .poem-list button.poem-item.current, :root[data-theme="dark"] .dialog-close:hover { background: #2a1d10; }
:root[data-theme="dark"] .synonym-list li:has(.synonym-link):hover, :root[data-theme="dark"] .word-dialog-content ul li:has(.synonym-link):hover { background: #3a2a1b; }
:root[data-theme="dark"] .notice.error { background: #2e1512; color: #f0a99f; }
:root[data-theme="dark"] .word-chip { border-color: #3a2a1b; }
:root[data-theme="dark"] .reference-field > span { color: #e0aa60; }
:root[data-theme="dark"] dialog::backdrop { background: rgba(0, 0, 0, .6); }
:root[data-theme="dark"] .hub-home { background: rgba(28, 20, 13, .92); }
.reference-field > span { font-size: 1rem; }
:root[data-theme="dark"] .poem-list button.poem-item { color: #f3e6d0; }
:root[data-theme="dark"] .dialog-close { color: #a99a85; }
:root[data-theme="dark"] .dialog-close:hover { color: #f3e6d0; }
:root[data-theme="dark"] .poem-body { background: transparent; }
:root[data-theme="dark"] .poem-marks i { background: rgba(255, 238, 0, .3); }
:root[data-theme="dark"] .poem-gutter li.marked { color: #1a1500; background: rgba(255, 238, 0, .7); }
:root[data-theme="dark"] .marking .poem-gutter li[data-verse]:hover { background: rgba(255, 238, 0, .22); color: #f3e6d0; }
:root[data-theme="dark"] .mark-toggle { color: #a99a85; background: transparent; }
:root[data-theme="dark"] .mark-toggle:hover { color: #f3e6d0; }
:root[data-theme="dark"] .mark-toggle[aria-pressed="true"] { color: #1a1500; background: #ffe94d; border-color: #ffe94d; }
:root[data-theme="dark"] .word-badge { color: #fff; border-color: #120d09; }
:root[data-theme="dark"] .poem-gutter { color: #8a7352; background: #17100a; border-right-color: #2e2216; }
:root[data-theme="dark"] .poem-title::placeholder, :root[data-theme="dark"] .poem-body::placeholder { color: #6b5a45; }
:root[data-theme="dark"] textarea, :root[data-theme="dark"] select, :root[data-theme="dark"] .segmented,
:root[data-theme="dark"] .definition-option .checkmark, :root[data-theme="dark"] .hub-home { background: #1c140d; color: var(--ink); }
:root[data-theme="dark"] .segmented input:checked + span { background: #2a1d10; color: #f3e6d0; border-color: #3a2a1b; }
:root[data-theme="dark"] input { border-bottom-color: #6b5a45; }
:root[data-theme="dark"] .poem-editor, :root[data-theme="dark"] .status-field select, :root[data-theme="dark"] .view-mode input:checked + span { background: #1c140d; color: #f3e6d0; }
:root[data-theme="dark"] .mode-toggle[aria-pressed="true"], :root[data-theme="dark"] .badge.published { color: #1a0f06; background: #c98f4e; border-color: #c98f4e; }
/* Botons del tema fosc: píndoles, el principal daurat amb degradat i la resta translúcids amb vora fina */
:root[data-theme="dark"] button { border-radius: 999px; letter-spacing: .02em; transition: background .18s ease, border-color .18s ease, color .18s ease, box-shadow .18s ease, filter .18s ease; }
:root[data-theme="dark"] button:hover { transform: none; }
:root[data-theme="dark"] #save-poem, :root[data-theme="dark"] .form-buttons button[type="submit"], :root[data-theme="dark"] .login-card button[type="submit"] {
  padding: 10px 20px; color: #1a1006; background: linear-gradient(180deg, #ecc27e 0%, #c9904f 100%); border: 1px solid rgba(255, 222, 170, .35);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .28), 0 8px 18px -10px rgba(224, 170, 96, .7);
}
:root[data-theme="dark"] #save-poem:hover, :root[data-theme="dark"] .form-buttons button[type="submit"]:hover, :root[data-theme="dark"] .login-card button[type="submit"]:hover { filter: brightness(1.08); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .3), 0 10px 22px -10px rgba(224, 170, 96, .85); }
:root[data-theme="dark"] .secondary, :root[data-theme="dark"] .secondary-small, :root[data-theme="dark"] .mode-toggle, :root[data-theme="dark"] .mic-button,
:root[data-theme="dark"] .recite-button, :root[data-theme="dark"] .poem-play, :root[data-theme="dark"] .synonyms-main {
  color: #ecc98f; background: rgba(224, 170, 96, .06); border: 1px solid rgba(224, 170, 96, .26);
}
:root[data-theme="dark"] .secondary:hover, :root[data-theme="dark"] .secondary-small:hover, :root[data-theme="dark"] .mode-toggle:hover, :root[data-theme="dark"] .mic-button:hover,
:root[data-theme="dark"] .recite-button:hover, :root[data-theme="dark"] .poem-play:hover, :root[data-theme="dark"] .synonyms-main:hover {
  color: #f6ddb0; background: rgba(224, 170, 96, .14); border-color: rgba(224, 170, 96, .5);
}
:root[data-theme="dark"] .mode-toggle[aria-pressed="true"] { color: #1a1006; background: linear-gradient(180deg, #ecc27e, #c9904f); border-color: transparent; }
:root[data-theme="dark"] .mic-button[aria-pressed="true"], :root[data-theme="dark"] .recite-button.on { color: #fff; background: #d93025; border-color: #d93025; }
:root[data-theme="dark"] .recite-button.on svg { color: #fff; }
:root[data-theme="dark"] .poem-mic { background: #1c140d; }
:root[data-theme="dark"] .poem-play.playing { color: #1a1006; background: #e0aa60; border-color: #e0aa60; }
:root[data-theme="dark"] .status-field select { border-radius: 999px; padding: 8px 14px; border-color: rgba(224, 170, 96, .26); }
:root[data-theme="dark"] .recitation { border-color: #3a2a1b; background: rgba(255, 240, 215, .02); }
:root[data-theme="dark"] .voice-meter { background: rgba(217, 48, 37, .12); }
:root[data-theme="dark"] :is(.recitation-toggle, .recitation-toggle:hover) { color: #a99a85; background: transparent; border: 0; box-shadow: none; }
:root[data-theme="dark"] .recitation-toggle:hover, :root[data-theme="dark"] .recitation-toggle[aria-expanded="true"] { color: #ecc98f; }
/* La paraula d'exemple de «Paraula de referència» és només una pista: pàl·lida, sense negreta */
:root[data-theme="dark"] #word::placeholder { color: rgba(243, 230, 208, .24); }
:root[data-theme="dark"] .hub-home { background: rgba(14, 12, 10, .92); }
/* Incrustat al hub: fons transparent perquè es vegin la lluna i les estrelles del hub, com a la resta de la web */
html, body { background: transparent !important; }
:root[data-theme="dark"] .poem-delete { color: #a99a85; background: transparent; border: 0; }
:root[data-theme="dark"] .poem-delete:hover { color: #ee9a86; background: rgba(238, 154, 134, .1); }
:root[data-theme="dark"] .poem-confirm-yes { color: #fff; background: #b8432f; border: 0; box-shadow: none; }
:root[data-theme="dark"] .poem-confirm-no { color: #a99a85; background: transparent; border: 1px solid #3a2a1b; }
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
};
`,
);
console.log(`sync-poemes-ui: ${target}`);
