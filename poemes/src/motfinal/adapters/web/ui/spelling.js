// ---- Ortografia: es verifica només quan es demana (botó «Ortografia») i sempre abans de desar el poema ----
// El corrector el dona qui allotja l'aplicació (MOTFINAL.spell: un script que exposa window.PoemSpell); el text no surt
// del navegador. Si no n'hi ha, no es mostra el botó i es desa directament.
const spellButton = document.querySelector("#spell-check");
const spellDialog = document.querySelector("#spell-dialog");
const spellTitle = document.querySelector("#spell-title");
const spellIntro = document.querySelector("#spell-intro");
const spellList = document.querySelector("#spell-list");
const spellFix = document.querySelector("#spell-fix");
const spellKeep = document.querySelector("#spell-keep");
const spellCancel = document.querySelector("#spell-cancel");
const SPELL_TIMEOUT = 20000; // amb mala connexió, desar no s'ha de quedar penjat baixant el diccionari
let spellEngine = null;
let spellBusy = false;

spellButton.hidden = !window.MOTFINAL.spell;

function loadSpell() {
  spellEngine ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = window.MOTFINAL.spell;
    script.onload = () => (window.PoemSpell ? resolve(window.PoemSpell) : reject(new Error("corrector")));
    script.onerror = () => { script.remove(); reject(new Error("corrector")); };
    document.head.append(script);
  }).catch((error) => {
    spellEngine = null; // es pot tornar a provar
    throw error;
  });
  return spellEngine;
}

// Correcció que surt triada d'entrada: si només falla un accent, aquella; si porta majúscula (pot ser un nom propi), cap.
function proposal({ word, suggestions }) {
  const bare = (w) => w.normalize("NFD").replace(/[\u0300-\u036f·]/g, "").toLowerCase();
  const accent = suggestions.find((s) => bare(s) === bare(word));
  if (accent) return accent;
  return /^\p{Lu}/u.test(word) ? null : suggestions[0] ?? null;
}

// Faltes del títol i dels versos, amb el camp on són i el número de vers (com els del marge) o de paràgraf.
async function spellIssues() {
  const work = (async () => {
    const engine = await loadSpell();
    const found = [];
    for (const field of [poemTitle, poemBody]) {
      const text = field.value;
      for (const issue of await engine.findIssues(text)) {
        const verse = text.slice(0, issue.index).split("\n").filter((line, i, all) => line.trim() || i === all.length - 1).length;
        found.push({ ...issue, field, where: field === poemTitle ? "Títol" : `${prose ? "Paràgraf" : "Vers"} ${verse}`, to: proposal(issue) });
      }
    }
    return found;
  })();
  let timer = 0;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("temps")), SPELL_TIMEOUT); });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

function renderIssues(issues, saving) {
  const n = issues.length;
  spellTitle.textContent = n === 1 ? "1 possible falta" : `${n} possibles faltes`;
  spellList.innerHTML = issues
    .map((issue, i) => {
      const options = issue.suggestions.map(
        (s, k) => `<button type="button" class="spell-option" data-issue="${i}" data-option="${k}" aria-pressed="${issue.to === s}">${esc(s)}</button>`,
      );
      return `<li><span class="spell-where">${issue.where}</span><strong class="spell-word">${esc(issue.word)}</strong>
        <span class="spell-options">${options.join("") || '<small class="spell-none">Sense suggeriments</small>'}
          <button type="button" class="spell-option keep" data-issue="${i}" data-option="-1" aria-pressed="${issue.to === null}">Deixa-la igual</button>
          <button type="button" class="spell-ignore" data-ignore="${i}" title="És correcta: no la tornis a marcar mai més">Ignora sempre</button>
        </span></li>`;
    })
    .join("");
  spellFix.disabled = !issues.some((issue) => issue.to !== null);
  spellFix.textContent = saving ? "Corregir i desar" : "Corregir";
  spellKeep.textContent = saving ? "Desar sense corregir" : "Deixar-ho igual";
  spellCancel.hidden = !saving;
}

// Ensenya les faltes i espera la decisió: «fix», «keep» o «cancel».
function askIssues(issues, saving) {
  return new Promise((resolve) => {
    let answer = "cancel";
    const choose = (value) => () => { answer = value; spellDialog.close(); };
    spellIntro.textContent = "Tria la correcció de cada paraula. Només es canviarà si cliques «" + (saving ? "Corregir i desar" : "Corregir") + "».";
    spellFix.onclick = choose("fix");
    spellKeep.onclick = choose("keep");
    spellCancel.onclick = choose("cancel");
    spellList.onclick = (event) => {
      const option = event.target.closest("[data-option]");
      const ignore = event.target.closest("[data-ignore]");
      if (option) {
        const issue = issues[Number(option.dataset.issue)];
        issue.to = issue.suggestions[Number(option.dataset.option)] ?? null;
      } else if (ignore) {
        const word = issues[Number(ignore.dataset.ignore)].word;
        window.PoemSpell.ignoreWord(word);
        issues.splice(0, issues.length, ...issues.filter((issue) => issue.word.toLowerCase() !== word.toLowerCase()));
        if (!issues.length) return choose("keep")(); // ja no queda cap falta
      } else return;
      const again = option && `[data-issue="${option.dataset.issue}"][data-option="${option.dataset.option}"]`;
      renderIssues(issues, saving);
      (again ? spellList.querySelector(again) : spellKeep).focus();
    };
    spellDialog.onclose = () => resolve(answer);
    renderIssues(issues, saving);
    spellDialog.showModal();
    (spellFix.disabled ? spellKeep : spellFix).focus();
  });
}

function applyIssues(issues) {
  let fixed = 0;
  // De baix a dalt: així les posicions de les que falten no es mouen.
  for (const issue of [...issues].sort((a, b) => b.index - a.index)) {
    if (issue.to === null) continue;
    const text = issue.field.value;
    issue.field.value = text.slice(0, issue.index) + issue.to + text.slice(issue.index + issue.word.length);
    fixed += 1;
  }
  updateGutter();
  return fixed;
}

const fixedText = (n) => (n === 1 ? "1 paraula corregida" : `${n} paraules corregides`);

// Verifica el poema i, si cal, pregunta. Torna { answer, fixed, failed }; answer: «clean», «fix», «keep» o «cancel».
async function reviewPoem(saving) {
  for (;;) {
    const title = poemTitle.value;
    const body = poemBody.value;
    const same = () => poemTitle.value === title && poemBody.value === body;
    const focused = document.activeElement;
    let issues;
    showMessage("Verificant l'ortografia…");
    poemArea.inert = true; // que no es canviï de poema a mitja verificació
    try {
      issues = await spellIssues();
    } catch {
      return { answer: "keep", fixed: 0, failed: true };
    } finally {
      poemArea.inert = false;
      focused?.focus?.({ preventScroll: true });
    }
    if (!same()) continue; // el dictat encara hi escrivia: es torna a mirar
    showMessage("");
    if (!issues.length) return { answer: "clean", fixed: 0 };
    const answer = await askIssues(issues, saving);
    if (answer === "fix" && !same()) continue;
    return { answer, fixed: answer === "fix" ? applyIssues(issues) : 0 };
  }
}

async function checkSpelling() {
  if (spellBusy) return;
  spellBusy = true;
  try {
    const { answer, fixed, failed } = await reviewPoem(false);
    if (failed) showMessage("No s'ha pogut verificar l'ortografia. Torna-ho a provar.", true);
    else if (answer === "clean") showMessage("✓ Ortografia verificada: cap falta.");
    else if (answer === "fix") showMessage(`${fixedText(fixed)}. Encara no s'ha desat.`);
  } finally {
    spellBusy = false;
  }
}

// «Desar» (botó o Ctrl+S): primer verifica i, si hi ha faltes, pregunta què se'n fa.
async function checkAndSave() {
  if (!window.MOTFINAL.spell) return savePoem();
  if (spellBusy) return false;
  spellBusy = true;
  try {
    const { answer, fixed, failed } = await reviewPoem(true);
    if (answer === "cancel") {
      showMessage("No s'ha desat.");
      return false;
    }
    if (!(await savePoem())) return false;
    const note = failed ? "No s'ha pogut verificar l'ortografia." : fixed ? `${fixedText(fixed)}.` : answer === "clean" ? "Cap falta d'ortografia." : "";
    if (note) showMessage(`${poemMessage.textContent} ${note}`);
    return true;
  } finally {
    spellBusy = false;
  }
}

spellButton.addEventListener("click", checkSpelling);
