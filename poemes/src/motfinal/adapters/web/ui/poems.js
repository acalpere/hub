const poemTitle = document.querySelector("#poem-title");
const poemBody = document.querySelector("#poem-body");
const poemGutter = document.querySelector("#poem-gutter");
const poemStatus = document.querySelector("#poem-status");
const poemMessage = document.querySelector("#poem-message");
const poemDates = document.querySelector("#poem-dates");
const poemList = document.querySelector("#poem-list");
const savePoemButton = document.querySelector("#save-poem");
const newPoemButton = document.querySelector("#new-poem");

const STATUS_LABELS = { in_progress: "En procés", finished: "Acabat", published: "Publicat", reference: "Referència" };
let currentPoem = null;
let currentReference = null; // poema de referència obert al costat (vegeu el final)
let lastList = [];
let marks = new Set(); // números dels versos (o paràgrafs, en un text lligat) marcats
let prose = false; // text lligat: paràgrafs seguits, quadre ample i sense números de vers
const markButton = document.querySelector("#mark-mode");
const poemMarks = document.querySelector("#poem-marks");
const poemEditor = document.querySelector(".poem-editor");

const loginCard = document.querySelector("#login-card");
const loginPassword = document.querySelector("#login-password");
const loginError = document.querySelector("#login-error");
const poemArea = document.querySelector("#poem-area");
const logoutButton = document.querySelector("#logout");

// Totes les peticions als poemes porten la capçalera anti-CSRF i gestionen la sessió caducada.
async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "X-Requested-With": window.MOTFINAL.csrf, ...(options.headers || {}) },
    credentials: "same-origin",
  });
  if (response.status === 401) needLogin();
  return response;
}

function needLogin() {
  // Incrustat al hub: la sessió és la del hub. Sola: formulari de contrasenya propi.
  if (window.MOTFINAL.auth === "host" && window.MOTFINAL.loginUrl) {
    (window.top || window).location.assign(window.MOTFINAL.loginUrl);
  } else {
    showLogin();
  }
}

function showLogin() {
  loginCard.hidden = false;
  poemArea.hidden = true;
  loginPassword.focus();
}

async function checkSession() {
  if (window.MOTFINAL.auth === "host") {
    loginCard.hidden = true;
    poemArea.hidden = false;
    loadList();
    return;
  }
  try {
    const response = await fetch(`${window.MOTFINAL.api}/session`, { credentials: "same-origin" });
    const status = await response.json();
    logoutButton.hidden = !status.required;
    if (status.authenticated) {
      loginCard.hidden = true;
      poemArea.hidden = false;
      loadList();
    } else {
      showLogin();
    }
  } catch {
    showMessage("No s'ha pogut comprovar la sessió.", true);
  }
}

loginCard.addEventListener("submit", async (event) => {
  event.preventDefault();
  const response = await api(`${window.MOTFINAL.api}/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: loginPassword.value }),
  });
  if (response.ok) {
    loginPassword.value = "";
    loginError.hidden = true;
    checkSession();
    return;
  }
  const detail = (await response.json().catch(() => ({}))).detail;
  loginError.textContent = typeof detail === "string" ? detail : "No s'ha pogut entrar.";
  loginError.hidden = false;
});

logoutButton.addEventListener("click", async () => {
  await api(`${window.MOTFINAL.api}/session`, { method: "DELETE" });
  fill(null);
  showLogin();
});

const dateFormat = new Intl.DateTimeFormat("ca", { dateStyle: "long", timeStyle: "short" });
function formatDate(value) {
  return value ? dateFormat.format(new Date(value)) : "";
}

function esc(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

// Amplada que demana el vers més llarg de cada quadre, perquè s'eixampli (i empenyi el cercador) en lloc de fer scroll.
// El CSS hi posa els límits (--poem-need i --reference-need a main.workspace).
const ruler = document.createElement("div");
ruler.setAttribute("aria-hidden", "true");
ruler.style.cssText = "position:fixed;left:0;top:0;width:max-content;visibility:hidden;pointer-events:none;white-space:pre;";
document.body.append(ruler);
function neededWidth(body) {
  const card = body.closest(".poem-card");
  if (!card.offsetWidth || !body.value) return 0;
  const style = getComputedStyle(body);
  for (const k of ["font", "letterSpacing", "wordSpacing", "tabSize"]) ruler.style[k] = style[k];
  ruler.textContent = body.value;
  const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  // Marge petit perquè el cursor i els números de tres xifres també hi càpiguen.
  return Math.ceil(ruler.getBoundingClientRect().width + padding + card.offsetWidth - body.clientWidth) + 10;
}
function fitWidths() {
  const needs = prose ? [0, 0] : [neededWidth(poemBody), neededWidth(referenceBody)]; // lligat: l'amplada és fixa
  workspace.style.setProperty("--poem-need", `${needs[0]}px`);
  workspace.style.setProperty("--reference-need", `${needs[1]}px`);
}

// Alçada real de cada vers dins del quadre: un vers que no cap continua a sota i ocupa més d'una fila.
let mirror = null;
function verseHeights(lines) {
  const style = getComputedStyle(poemBody);
  const lineHeight = parseFloat(style.lineHeight) || 1.7 * parseFloat(style.fontSize);
  if (!/wrap/.test(style.whiteSpace) || !poemBody.clientWidth) return lines.map(() => lineHeight);
  if (!mirror) {
    mirror = document.createElement("div");
    mirror.setAttribute("aria-hidden", "true");
    mirror.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;box-sizing:border-box;";
    poemBody.parentElement.append(mirror);
  }
  for (const k of ["font", "letterSpacing", "wordSpacing", "textIndent", "paddingLeft", "paddingRight", "overflowWrap", "wordBreak", "tabSize"]) mirror.style[k] = style[k];
  mirror.style.whiteSpace = "pre-wrap";
  mirror.style.width = `${poemBody.clientWidth}px`;
  mirror.replaceChildren(...lines.map((line) => {
    const row = document.createElement("div");
    row.textContent = line || "\u00a0";
    return row;
  }));
  return [...mirror.children].map((row) => Math.max(lineHeight, row.getBoundingClientRect().height));
}

function updateGutter() {
  // Numera els versos: línies no buides, i les estrofes (línies en blanc) no compten.
  // Un vers que no cap fa més alt el seu número, de manera que la continuació no en porta cap.
  const lines = poemBody.value.split("\n");
  fitWidths();
  growReference(); // la seva amplada depèn de la del poema
  poemBody.style.height = "auto";
  poemBody.style.height = `${Math.max(320, poemBody.scrollHeight)}px`;
  const heights = verseHeights(lines);
  const style = getComputedStyle(poemBody);
  const lineHeight = parseFloat(style.lineHeight) || 1.7 * parseFloat(style.fontSize);
  let verse = 0;
  let y = parseFloat(style.paddingTop) || 0;
  const bars = [];
  poemGutter.innerHTML = lines
    .map((line, i) => {
      const h = heights[i];
      const tall = h > lineHeight + 1 ? ` style="height:${h}px"` : "";
      const long = tall ? " long" : "";
      const top = y;
      y += h;
      if (!line.trim()) return `<li${tall}>&nbsp;</li>`;
      const n = ++verse;
      if (marks.has(n)) bars.push([top, h]);
      return `<li data-verse="${n}" class="${marks.has(n) ? "marked" : ""}${long}"${tall}>${n}</li>`;
    })
    .join("");
  // Franges fluorescents darrere el text: una per vers marcat, tan alta com el vers.
  poemMarks.innerHTML = bars.map(([top, h]) => `<i style="top:${top}px;height:${h}px"></i>`).join("");
}
let resizeTimer = 0;
window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(updateGutter, 120); });
document.fonts?.addEventListener?.("loadingdone", () => updateGutter()); // amb la lletra definitiva els versos fan una altra amplada

// Versos o text lligat. El text no es toca: només canvia com es presenta (i es desa amb el poema).
const formatButtons = document.querySelectorAll("#poem-format button");
function setFormat(on) {
  prose = on;
  workspace.classList.toggle("prose", on);
  for (const button of formatButtons) button.setAttribute("aria-pressed", String((button.dataset.format === "prose") === on));
  document.querySelector("#poem-heading").textContent = on ? "El text" : "El poema";
  poemBody.placeholder = on ? "Escriu o dicta el text…" : "Escriu o dicta els versos…";
  poemBody.setAttribute("aria-label", on ? "Text" : "Versos");
  const hint = on ? "Marcador: clica un paràgraf per marcar-lo o desmarcar-lo" : "Marcador: clica el número d'un vers per marcar-lo o desmarcar-lo";
  markButton.title = hint;
  markButton.setAttribute("aria-label", hint);
}
for (const button of formatButtons) {
  button.addEventListener("click", () => {
    setFormat(button.dataset.format === "prose");
    updateGutter();
  });
}

markButton.addEventListener("click", () => {
  const on = markButton.getAttribute("aria-pressed") !== "true";
  markButton.setAttribute("aria-pressed", String(on));
  poemEditor.classList.toggle("marking", on);
});
poemGutter.addEventListener("click", (event) => {
  const item = event.target.closest("li[data-verse]");
  if (!item || markButton.getAttribute("aria-pressed") !== "true") return;
  const n = Number(item.dataset.verse);
  toggleMark(n);
});
// En un text lligat no hi ha números: amb el marcador activat es clica el paràgraf mateix.
poemBody.addEventListener("click", () => {
  if (!prose || markButton.getAttribute("aria-pressed") !== "true" || poemBody.selectionStart !== poemBody.selectionEnd) return;
  const lines = poemBody.value.split("\n");
  const line = poemBody.value.slice(0, poemBody.selectionStart).split("\n").length;
  if (lines[line - 1].trim()) toggleMark(lines.slice(0, line).filter((l) => l.trim()).length);
});
function toggleMark(n) {
  if (!marks.delete(n)) marks.add(n);
  updateGutter();
}

function showMessage(text, error = false) {
  poemMessage.hidden = !text;
  poemMessage.textContent = text;
  poemMessage.classList.toggle("error", error);
}

function renderDates() {
  if (!currentPoem) {
    poemDates.hidden = true;
    return;
  }
  const rows = [["Creat", currentPoem.created_at], ["Darrer desat", currentPoem.updated_at]];
  if (currentPoem.finished_at) rows.push(["Acabat", currentPoem.finished_at]);
  if (currentPoem.published_at) rows.push(["Publicat", currentPoem.published_at]);
  poemDates.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${formatDate(v)}</dd>`).join("");
  poemDates.hidden = false;
}

const PLAY_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>';
const TRASH_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>';
let confirmingId = null; // fila on es demana confirmació per esborrar
const PAUSE_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';

function renderList(poems) {
  if (!poems.some((p) => p.status !== "reference")) {
    poemList.innerHTML = '<li class="poem-empty">Encara no n\'hi ha cap.</li>';
    return;
  }
  // La referència d'un poema va just a sota seu, una mica entrada; les altres són al repositori.
  const byId = new Map(poems.map((p) => [p.id, p]));
  const linked = new Set(poems.map((p) => p.reference_id).filter((id) => byId.get(id)?.status === "reference"));
  const ordered = [];
  for (const p of poems) {
    if (p.status === "reference") continue;
    ordered.push(p);
    if (p.reference_id && linked.has(p.reference_id)) ordered.push(byId.get(p.reference_id));
  }
  // Cada fila: títol, estat i, si hi ha recitat, el botó per escoltar-lo a la dreta.
  poemList.innerHTML = ordered
    .map(
      (p) => `<li class="poem-row${p.status === "reference" ? " is-reference" : ""}"><button type="button" class="poem-item ${currentPoem?.id === p.id || currentReference?.id === p.id ? "current" : ""}" data-id="${p.id}">
        <strong>${esc(p.title) || "<em>Sense títol</em>"}</strong>
        <span class="badge ${p.status}">${STATUS_LABELS[p.status]}</span>${p.prose ? '<span class="badge prose">Text lligat</span>' : ""}<small>${formatDate(p.updated_at)}</small>
      </button>${p.recited_at
        ? `<button type="button" class="poem-play${playingId === p.id ? " playing" : ""}" data-play="${p.id}" aria-label="Escolta el recitat de «${esc(p.title)}»" title="Escolta el recitat (${formatDate(p.recited_at)})">${playingId === p.id ? PAUSE_ICON : PLAY_ICON}</button>`
        : ""}${confirmingId === p.id
        ? `<span class="poem-confirm" role="alert">Esborrar-lo${p.recited_at ? " amb el recitat" : ""}? <button type="button" class="poem-confirm-yes" data-delete-yes="${p.id}">Esborra</button><button type="button" class="poem-confirm-no" data-delete-no="${p.id}">No</button></span>`
        : `<button type="button" class="poem-delete" data-delete="${p.id}" aria-label="Esborra «${esc(p.title)}»" title="Esborra el poema">${TRASH_ICON}</button>`}</li>`,
    )
    .join("");
}

function fill(poem) {
  currentPoem = poem;
  poemTitle.value = poem?.title ?? "";
  poemBody.value = poem?.body ?? "";
  poemStatus.value = poem?.status ?? "in_progress";
  marks = new Set(poem?.marks ?? []);
  setFormat(poem?.prose ?? false);
  updateGutter();
  renderDates();
  renderRecitation();
  showMessage("");
  loadReference(poem);
}

async function loadList() {
  try {
    const response = await api(`${window.MOTFINAL.api}/poems`);
    if (!response.ok) throw new Error();
    lastList = await response.json();
    renderList(lastList);
  } catch {
    showMessage("No s'ha pogut carregar la llista de poemes.", true);
  }
}

async function savePoem() {
  savePoemButton.disabled = true;
  try {
    const payload = { title: poemTitle.value, body: poemBody.value, status: poemStatus.value, marks: [...marks].sort((a, b) => a - b), prose };
    const response = await api(currentPoem ? `${window.MOTFINAL.api}/poems/${currentPoem.id}` : `${window.MOTFINAL.api}/poems`, {
      method: currentPoem ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error();
    currentPoem = await response.json();
    poemTitle.value = currentPoem.title; // pot ser el títol provisional
    renderDates();
    showMessage(`Desat el ${formatDate(currentPoem.updated_at)}.`);
    await loadList();
    return true;
  } catch {
    showMessage("No s'ha pogut desar el poema.", true);
    return false;
  } finally {
    savePoemButton.disabled = false;
  }
}

poemBody.addEventListener("input", updateGutter);
poemBody.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    checkAndSave(); // a spelling.js
  }
});
savePoemButton.addEventListener("click", () => checkAndSave());
newPoemButton.addEventListener("click", () => {
  fill(null);
  loadList();
  poemTitle.focus();
});
poemList.addEventListener("click", async (event) => {
  const play = event.target.closest("[data-play]");
  if (play) return togglePlay(Number(play.dataset.play));
  const ask = event.target.closest("[data-delete]");
  if (ask) { confirmingId = Number(ask.dataset.delete); return renderList(lastList); }
  if (event.target.closest("[data-delete-no]")) { confirmingId = null; return renderList(lastList); }
  const yes = event.target.closest("[data-delete-yes]");
  if (yes) return deletePoem(Number(yes.dataset.deleteYes));
  const item = event.target.closest("[data-id]");
  if (!item) return;
  // Una referència s'obre amb el seu poema al costat.
  const parent = lastList.find((p) => p.reference_id === Number(item.dataset.id));
  const response = await api(`${window.MOTFINAL.api}/poems/${parent ? parent.id : item.dataset.id}`);
  if (!response.ok) return showMessage("No s'ha pogut obrir el poema.", true);
  fill(await response.json());
  loadList();
});

checkSession();

// Esborrar un poema des de la llista (amb el seu recitat). Es demana confirmació a la mateixa fila.
async function deletePoem(id) {
  confirmingId = null;
  if (playingId === id) listAudio.pause();
  try {
    const response = await api(`${window.MOTFINAL.api}/poems/${id}`, { method: "DELETE" });
    if (!response.ok && response.status !== 404) throw new Error();
    if (currentPoem?.id === id) fill(null);
    else if (currentReference?.id === id) { currentPoem = currentPoem && { ...currentPoem, reference_id: null }; fillReference(null); showReference(false); }
    showMessage("Poema esborrat.");
  } catch {
    showMessage("No s'ha pogut esborrar el poema.", true);
  }
  await loadList();
}

// ---- Dictat dels versos: el micròfon de l'editor escriu on hi ha el cursor (també es pot seguir escrivint) ----
window.MotVoice?.attach({
  button: document.querySelector("#poem-mic"),
  field: poemBody,
  meterEl: document.querySelector("#poem-meter"),
  verses: true,
  isProse: () => prose,
  proseHint: "T'escolto… digues «punt i a part» per canviar de línia i «nou paràgraf» per deixar una línia en blanc. Toca el micròfon per acabar.",
  onChange: updateGutter,
});

// ---- Recitar: grava el poema en veu; només es guarda el darrer recitat de cada poema ----
const reciteButton = document.querySelector("#recite-poem");
const reciteMeterEl = document.querySelector("#recite-meter");
const recitationBox = document.querySelector("#recitation");
const recitationAudio = document.querySelector("#recitation-audio");
const recitationDate = document.querySelector("#recitation-date");
const listAudio = document.querySelector("#list-audio");
let recorder = null;
let reciteLevel = null;
let reciteTimer = 0;
let playingId = null;

const recitationUrl = (id, at) => `${window.MOTFINAL.api}/poems/${id}/recitation?v=${encodeURIComponent(at || "")}`;

// El reproductor del recitat es pot amagar i tornar a mostrar; es recorda en aquest dispositiu (per defecte, amagat).
const recitationToggle = document.querySelector("#recitation-toggle");
const recitationToggleText = document.querySelector("#recitation-toggle-text");
let recitationOpen = localStorage.getItem("poemes-recitat-visible") === "1";

function renderRecitation() {
  if (!currentPoem?.recited_at) {
    recitationBox.hidden = true;
    recitationToggle.hidden = true;
    recitationAudio.pause();
    recitationAudio.removeAttribute("src");
    return;
  }
  recitationDate.textContent = formatDate(currentPoem.recited_at);
  const url = recitationUrl(currentPoem.id, currentPoem.recited_at);
  if (recitationAudio.getAttribute("src") !== url) recitationAudio.src = url;
  recitationToggle.hidden = false;
  recitationToggle.setAttribute("aria-expanded", String(recitationOpen));
  recitationToggleText.textContent = recitationOpen ? "Amaga el recitat" : "Mostra el recitat";
  recitationBox.hidden = !recitationOpen;
  if (!recitationOpen) recitationAudio.pause();
}

recitationToggle.addEventListener("click", () => {
  recitationOpen = !recitationOpen;
  try { localStorage.setItem("poemes-recitat-visible", recitationOpen ? "1" : "0"); } catch { /* sense emmagatzematge */ }
  renderRecitation();
});

function pickMime() {
  const options = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"];
  return options.find((type) => window.MediaRecorder?.isTypeSupported?.(type)) || "";
}

function setReciting(on) {
  reciteButton.setAttribute("aria-pressed", String(on));
  reciteButton.classList.toggle("on", on);
  reciteButton.querySelector("span").textContent = on ? "Atura" : "Recitar";
  if (!on) {
    clearInterval(reciteTimer);
    reciteLevel?.stop();
    reciteLevel = null;
  }
}

async function startRecitation() {
  if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) {
    return showMessage("Aquest navegador no pot gravar àudio.", true);
  }
  // Cal que el poema existeixi per desar-hi el recitat.
  if (!currentPoem && !(await savePoem())) return;
  let stream;
  try {
    // So de música, no de trucada: sense cancel·lació d'eco, supressió de soroll ni control automàtic de volum
    // (al mòbil feien que la veu sonés metàl·lica i a batzegades).
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1, sampleRate: 48000 },
    });
  } catch {
    return showMessage("No tinc permís per usar el micròfon.", true);
  }
  const mime = pickMime();
  const chunks = [];
  recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 64000 }); // 64 kbps mono: qualitat alta per a la veu
  const poemId = currentPoem.id;
  recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
  recorder.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop());
    setReciting(false);
    recorder = null;
    const blob = new Blob(chunks, { type: (mime || chunks[0]?.type || "audio/webm").split(";")[0] });
    if (!blob.size) return showMessage("La gravació ha quedat buida.", true);
    showMessage("Desant el recitat…");
    try {
      const response = await api(`${window.MOTFINAL.api}/poems/${poemId}/recitation`, {
        method: "PUT",
        headers: { "Content-Type": blob.type || "audio/webm" },
        body: blob,
      });
      if (!response.ok) {
        const detail = (await response.json().catch(() => ({}))).detail;
        throw new Error(typeof detail === "string" ? detail : "");
      }
      const saved = await response.json();
      if (currentPoem?.id === saved.id) {
        currentPoem = { ...currentPoem, recited_at: saved.recited_at };
        renderRecitation();
      }
      showMessage("Recitat desat. Només es guarda el darrer.");
      await loadList();
    } catch (error) {
      showMessage(error.message || "No s'ha pogut desar el recitat.", true);
    }
  };
  recorder.start(1000);
  setReciting(true);
  reciteLevel = window.MotVoice?.meter(reciteMeterEl, stream);
  const label = reciteMeterEl.querySelector(".voice-label");
  const started = Date.now();
  const tick = () => {
    const s = Math.floor((Date.now() - started) / 1000);
    label.textContent = `Gravant el recitat · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · toca «Atura» per acabar.`;
    if (s >= 8 * 60) recorder?.stop(); // límit d'uns 8 minuts (el servidor n'admet fins a 4 MB)
  };
  tick();
  reciteTimer = setInterval(tick, 500);
  showMessage("");
}

reciteButton.addEventListener("click", () => {
  if (recorder) recorder.stop();
  else startRecitation();
});

// Escoltar des de la llista, sense obrir el poema.
function togglePlay(id) {
  if (playingId === id && !listAudio.paused) {
    listAudio.pause();
    return;
  }
  const poem = lastList.find((p) => p.id === id);
  listAudio.src = recitationUrl(id, poem?.recited_at);
  playingId = id;
  listAudio.play().catch(() => showMessage("No s'ha pogut reproduir el recitat.", true));
  renderList(lastList);
}
listAudio.addEventListener("pause", () => { playingId = null; renderList(lastList); });
listAudio.addEventListener("ended", () => { playingId = null; renderList(lastList); });
recitationAudio.addEventListener("play", () => listAudio.pause());
listAudio.addEventListener("play", () => recitationAudio.pause());

// En seleccionar una paraula del poema, passa a «Paraula de referència».
const referenceInput = document.querySelector("#word");
function sendSelectionToReference() {
  const selected = poemBody.value.slice(poemBody.selectionStart, poemBody.selectionEnd).trim();
  if (!selected || selected.length > 160) return;
  if (!/^[\p{L}·'’-]+$/u.test(selected)) {
    // Una frase d'un text lligat passa al camp, però només es busca quan es demana.
    if (prose && !/\n/.test(selected) && selected !== referenceInput.value) {
      referenceInput.value = selected;
      referenceInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return;
  }
  if (selected === referenceInput.value && selected === lastAutoSearched) return;
  referenceInput.value = selected;
  referenceInput.dispatchEvent(new Event("input", { bubbles: true }));
  lastAutoSearched = selected;
  referenceInput.form.requestSubmit(); // busca paraules automàticament
}
let lastAutoSearched = "";
poemBody.addEventListener("mouseup", sendSelectionToReference);
poemBody.addEventListener("keyup", (event) => {
  if (event.shiftKey || event.key === "Shift") sendSelectionToReference();
});
poemBody.addEventListener("dblclick", sendSelectionToReference);

// ---- Poema de referència: un altre quadre al costat del poema, amb el model del qual surt el poema ----
// Es desa a part (estat «Referència», sense recitat) i queda enllaçat al poema; «Eliminar» el tanca.
const referenceToggle = document.querySelector("#reference-toggle");
const referenceCard = document.querySelector("#reference-card");
const referenceTitle = document.querySelector("#reference-title");
const referenceBody = document.querySelector("#reference-body");
const referenceAuthor = document.querySelector("#reference-author");
const referencePick = document.querySelector("#reference-pick");
const referenceSave = document.querySelector("#reference-save");
const referenceMessage = document.querySelector("#reference-message");
const referenceDelete = document.querySelector("#reference-delete");
const referenceConfirm = document.querySelector("#reference-confirm");
const workspace = document.querySelector("main.workspace");
let referenceLoad = 0;
updateGutter(); // primer dibuix, quan ja hi ha els dos quadres

function referenceSays(text, error = false) {
  referenceMessage.hidden = !text;
  referenceMessage.textContent = text;
  referenceMessage.classList.toggle("error", error);
}
function growReference() {
  referenceBody.style.height = "auto";
  referenceBody.style.height = `${Math.max(320, referenceBody.scrollHeight)}px`;
}
function showReference(on) {
  referenceCard.hidden = !on;
  workspace.classList.toggle("with-reference", on);
  referenceToggle.setAttribute("aria-pressed", String(on));
  referenceToggle.classList.toggle("has-reference", !!currentReference);
  referenceToggle.title = on ? "Amaga el poema de referència" : "Obre al costat un poema de referència per escriure'n un de nou";
  referenceConfirm.hidden = true;
  referenceDelete.hidden = false;
  updateGutter(); // el quadre del poema pot haver canviat d'amplada
}
function fillReference(reference) {
  currentReference = reference;
  referenceTitle.value = reference?.title ?? "";
  referenceAuthor.value = reference?.author ?? "";
  referencePick.hidden = !!reference;
  referenceBody.value = reference?.body ?? "";
  referenceSays("");
  referenceToggle.classList.toggle("has-reference", !!reference);
}
async function loadReference(poem) {
  const ticket = ++referenceLoad;
  fillReference(null);
  if (!poem?.reference_id) return showReference(false);
  try {
    const response = await api(`${window.MOTFINAL.api}/poems/${poem.reference_id}`);
    if (ticket !== referenceLoad) return;
    if (!response.ok) return showReference(false);
    fillReference(await response.json());
    showReference(true);
  } catch {
    showReference(false);
  }
}

async function saveReference() {
  referenceSave.disabled = true;
  try {
    // La referència penja d'un poema: si el poema encara no s'ha desat, es desa primer.
    if (!currentPoem && !(await savePoem())) throw new Error();
    const payload = { title: referenceTitle.value, author: referenceAuthor.value, body: referenceBody.value };
    const response = currentReference
      ? await api(`${window.MOTFINAL.api}/references/${currentReference.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await api(`${window.MOTFINAL.api}/poems/${currentPoem.id}/reference`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
    if (!response.ok) throw new Error();
    fillReference(await response.json());
    currentPoem = { ...currentPoem, reference_id: currentReference.id };
    referenceSays(`Referència desada el ${formatDate(currentReference.updated_at)}.`);
    referenceToggle.classList.add("has-reference");
    await loadList();
  } catch {
    referenceSays("No s'ha pogut desar la referència.", true);
  } finally {
    referenceSave.disabled = false;
  }
}

async function removeReference() {
  try {
    if (currentReference && currentPoem) {
      const response = await api(`${window.MOTFINAL.api}/poems/${currentPoem.id}/reference`, { method: "DELETE" });
      if (!response.ok && response.status !== 404) throw new Error();
      currentPoem = { ...currentPoem, reference_id: null };
    }
    fillReference(null);
    showReference(false);
    showMessage("Referència treta del poema (es queda al repositori com a utilitzada).");
    await loadList();
  } catch {
    referenceSays("No s'ha pogut eliminar la referència.", true);
  }
}

referenceToggle.addEventListener("click", () => {
  const open = referenceCard.hidden;
  showReference(open);
  if (open && !currentReference) referenceBody.focus();
});
document.querySelector("#reference-close").addEventListener("click", () => showReference(false));
referenceSave.addEventListener("click", saveReference);
referenceBody.addEventListener("input", updateGutter); // si creix, també pot moure el poema
for (const field of [referenceTitle, referenceAuthor, referenceBody]) {
  field.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveReference();
    }
  });
}
referenceDelete.addEventListener("click", () => {
  if (!currentReference) return removeReference(); // encara no desada: només es tanca
  referenceDelete.hidden = true;
  referenceConfirm.hidden = false;
});
document.querySelector("#reference-delete-no").addEventListener("click", () => {
  referenceConfirm.hidden = true;
  referenceDelete.hidden = false;
});
document.querySelector("#reference-delete-yes").addEventListener("click", removeReference);
window.MotVoice?.attach({
  button: document.querySelector("#reference-mic"),
  field: referenceBody,
  meterEl: document.querySelector("#reference-meter"),
  verses: true,
  onChange: updateGutter,
});

// ---- Repositori de poemes de referència (finestra): llista amb filtres, alta, canvis, baixa i triar ----
const refsDialog = document.querySelector("#references-dialog");
const refsBrowse = document.querySelector("#references-browse");
const refsList = document.querySelector("#references-list");
const refsSearch = document.querySelector("#references-search");
const refsAuthor = document.querySelector("#references-author");
const refsUsed = document.querySelector("#references-used");
const refsCount = document.querySelector("#references-count");
const refsLabel = document.querySelector("#references-label");
const refsTitle = document.querySelector("#references-title");
const refsForm = document.querySelector("#references-edit");
const refEditTitle = document.querySelector("#ref-edit-title");
const refEditAuthor = document.querySelector("#ref-edit-author");
const refEditBody = document.querySelector("#ref-edit-body");
const refEditUsed = document.querySelector("#ref-edit-used");
const refEditUsedBy = document.querySelector("#ref-edit-used-by");
const refEditMessage = document.querySelector("#ref-edit-message");
const refEditDelete = document.querySelector("#ref-edit-delete");
const refEditConfirm = document.querySelector("#ref-edit-confirm");
const authorsList = document.querySelector("#reference-authors");
let pool = [];
let picking = false; // oberta des del quadre de referència per triar-ne una
let editing = null; // referència que s'edita (null: una de nova)

const collator = new Intl.Collator("ca", { sensitivity: "base" });
const plain = (text) => (text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

async function loadPool() {
  const response = await api(`${window.MOTFINAL.api}/references`);
  if (!response.ok) throw new Error();
  pool = await response.json();
  const authors = [...new Set(pool.map((r) => r.author).filter(Boolean))].sort(collator.compare);
  const chosen = refsAuthor.value;
  refsAuthor.innerHTML = '<option value="">Tots els autors</option>' + authors.map((a) => `<option>${esc(a)}</option>`).join("");
  refsAuthor.value = authors.includes(chosen) ? chosen : "";
  authorsList.innerHTML = authors.map((a) => `<option value="${esc(a)}"></option>`).join("");
}

function renderPool() {
  const q = plain(refsSearch.value.trim());
  const rows = pool
    .filter((r) => !refsAuthor.value || r.author === refsAuthor.value)
    .filter((r) => refsUsed.value === "" || (refsUsed.value === "used") === !!r.used_at)
    .filter((r) => !q || plain(r.title).includes(q))
    .sort((a, b) => collator.compare(a.author || "~", b.author || "~") || collator.compare(a.title, b.title));
  refsCount.textContent = `${rows.length} de ${pool.length}`;
  if (!rows.length) {
    refsList.innerHTML = `<li class="poem-empty">${pool.length ? "Cap poema amb aquests filtres." : "Encara no n'hi ha cap. Afegeix-ne amb «+ Nou poema de referència»."}</li>`;
    return;
  }
  refsList.innerHTML = rows
    .map((r) => {
      const used = r.used_at
        ? `<span class="badge used">Utilitzat${r.used_by_title ? ` · «${esc(r.used_by_title)}»` : ""}</span>`
        : '<span class="badge free">Per utilitzar</span>';
      const use = picking && !r.used_at ? `<button type="button" class="ref-use" data-use="${r.id}">Fes-la servir</button>` : "";
      return `<li class="ref-row"><button type="button" class="ref-item" data-ref="${r.id}">
        <strong>${esc(r.title)}</strong><small>${esc(r.author) || "Autor desconegut"}</small>${used}
      </button>${use}</li>`;
    })
    .join("");
}

function showBrowse() {
  refsForm.hidden = true;
  refsBrowse.hidden = false;
  renderPool();
}

function editReference(reference) {
  editing = reference;
  refEditTitle.value = reference?.title ?? "";
  refEditAuthor.value = reference?.author ?? "";
  refEditBody.value = reference?.body ?? "";
  refEditUsed.checked = !!reference?.used_at;
  refEditUsedBy.textContent = reference?.used_at ? (reference.used_by_title ? `per «${reference.used_by_title}»` : "") : "";
  refEditDelete.hidden = !reference;
  refEditConfirm.hidden = true;
  refEditMessage.hidden = true;
  refsBrowse.hidden = true;
  refsForm.hidden = false;
  (reference ? refEditBody : refEditTitle).focus();
}

async function openPool(pick) {
  picking = pick;
  refsLabel.textContent = pick ? "Tria una referència" : "Repositori";
  refsTitle.textContent = pick ? "Quin poema et fa de model?" : "Poemes de referència";
  if (pick) refsUsed.value = "free";
  refsList.innerHTML = '<li class="poem-empty">Carregant…</li>';
  showBrowse();
  if (!refsDialog.open) refsDialog.showModal();
  try {
    await loadPool();
    renderPool();
  } catch {
    refsList.innerHTML = '<li class="poem-empty">No s\'ha pogut carregar el repositori.</li>';
  }
}

async function useReference(id) {
  try {
    if (!currentPoem && !(await savePoem())) throw new Error();
    const response = await api(`${window.MOTFINAL.api}/poems/${currentPoem.id}/reference/${id}`, { method: "PUT" });
    if (!response.ok) throw new Error();
    const reference = await response.json();
    currentPoem = { ...currentPoem, reference_id: reference.id };
    refsDialog.close();
    fillReference(reference);
    showReference(true);
    referenceSays("Referència triada del repositori. Ja queda marcada com a utilitzada.");
    await loadList();
  } catch {
    refsCount.textContent = "No s'ha pogut fer servir aquesta referència.";
  }
}

refsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = { title: refEditTitle.value, author: refEditAuthor.value, body: refEditBody.value, used: refEditUsed.checked };
  try {
    const response = await api(editing ? `${window.MOTFINAL.api}/references/${editing.id}` : `${window.MOTFINAL.api}/references`, {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error();
    const saved = await response.json();
    if (currentReference?.id === saved.id) fillReference(saved); // si és la que hi ha oberta al costat
    await loadPool();
    showBrowse();
    refsCount.textContent = `Desat «${saved.title}».`;
  } catch {
    refEditMessage.textContent = "No s'ha pogut desar.";
    refEditMessage.classList.add("error");
    refEditMessage.hidden = false;
  }
});
refEditDelete.addEventListener("click", () => { refEditDelete.hidden = true; refEditConfirm.hidden = false; });
document.querySelector("#ref-edit-delete-no").addEventListener("click", () => { refEditConfirm.hidden = true; refEditDelete.hidden = false; });
document.querySelector("#ref-edit-delete-yes").addEventListener("click", async () => {
  try {
    const response = await api(`${window.MOTFINAL.api}/references/${editing.id}`, { method: "DELETE" });
    if (!response.ok && response.status !== 404) throw new Error();
    if (currentReference?.id === editing.id) {
      currentPoem = currentPoem && { ...currentPoem, reference_id: null };
      fillReference(null);
      showReference(false);
    }
    await loadPool();
    showBrowse();
    await loadList();
  } catch {
    refEditMessage.textContent = "No s'ha pogut eliminar.";
    refEditMessage.classList.add("error");
    refEditMessage.hidden = false;
  }
});
document.querySelector("#ref-edit-back").addEventListener("click", showBrowse);
document.querySelector("#references-new").addEventListener("click", () => editReference(null));
document.querySelector("#close-references").addEventListener("click", () => refsDialog.close());
refsDialog.addEventListener("click", (event) => { if (event.target === refsDialog) refsDialog.close(); });
for (const control of [refsSearch, refsAuthor, refsUsed]) control.addEventListener("input", renderPool);
refsList.addEventListener("click", (event) => {
  const use = event.target.closest("[data-use]");
  if (use) return useReference(Number(use.dataset.use));
  const row = event.target.closest("[data-ref]");
  if (row) editReference(pool.find((r) => r.id === Number(row.dataset.ref)));
});
document.querySelector("#manage-references").addEventListener("click", () => openPool(false));
referencePick.addEventListener("click", () => openPool(true));
