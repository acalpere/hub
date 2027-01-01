// Dictat per veu (Web Speech API del navegador) i equalitzador del micròfon.
// Es fa servir per a l'entorn semàntic i per als versos del poema. Mentre dicta: botó vermell, equalitzador que es
// mou amb la veu i el text que encara no és definitiu es veu en directe. No s'atura amb les pauses: continua
// escoltant fins que es torna a tocar el micròfon.
window.MotVoice = (() => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  // Chromium (Linux) i Brave tenen el dictat però sense el servei de veu de Google: escolten i no transcriuen res.
  const brands = (navigator.userAgentData?.brands || []).map((b) => b.brand);
  const noVoiceService = !!navigator.brave || (brands.length > 0 && brands.some((b) => /chromium/i.test(b))
    && !brands.some((b) => /google chrome|microsoft edge|opera|samsung|yandex/i.test(b)));
  const NO_SERVICE = "Aquest navegador (Chromium o Brave) no té el servei de veu de Google i no transcriurà res. Obre acalpere.cat amb Google Chrome per dictar.";
  let meterBlocked = false; // alguns Android no deixen compartir el micròfon amb el reconeixement

  // Barres que es mouen amb el volum real (o animades, si no es pot llegir el micròfon).
  // `shared`: si ja hi ha un canal obert (p. ex. la gravació del recitat), l'equalitzador l'aprofita i no n'obre cap altre.
  function meter(element, shared = null) {
    const bars = [...element.querySelectorAll(".voice-bars span")];
    let stream = null;
    let ctx = null;
    let frame = 0;
    let stopped = false;
    function release() {
      cancelAnimationFrame(frame);
      if (!shared) stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => undefined);
      stream = null;
      ctx = null;
      element.classList.remove("live");
      bars.forEach((bar) => { bar.style.transform = ""; });
    }
    element.hidden = false;
    const source = shared ? Promise.resolve(shared)
      : !meterBlocked && navigator.mediaDevices?.getUserMedia ? navigator.mediaDevices.getUserMedia({ audio: true }) : null;
    if (source) {
      source.then((s) => {
        if (stopped) { if (!shared) s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        ctx.createMediaStreamSource(s).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        element.classList.add("live");
        const draw = () => {
          analyser.getByteFrequencyData(data);
          bars.forEach((bar, i) => {
            const v = (data[2 + i * 3] ?? 0) / 255;
            bar.style.transform = `scaleY(${Math.max(0.12, Math.min(1, v * 1.4))})`;
          });
          frame = requestAnimationFrame(draw);
        };
        draw();
      }).catch(() => undefined);
    }
    return {
      release,
      stop() { stopped = true; release(); element.hidden = true; },
    };
  }

  // Ordres dites en veu dins del poema. «Nova línia» (o «salt de línia», «punt i a part») canvia de vers;
  // «nova estrofa» deixa una línia en blanc. També s'accepten «nou vers» i com el reconeixedor l'acostuma a sentir.
  const W = "(?<![\\p{L}])"; // inici de paraula (també amb accents)
  const E = "(?![\\p{L}])"; // final de paraula
  // El reconeixedor sovint ho enganxa o ho deforma: «novestrofa», «nova astrofa», «no paràgraf»…
  const STANZA = new RegExp(`[\\s,.;:]*${W}(?:(?:nov[ae]?|nuev[ao])\\s*[ae]?s?tr[oò]f[ae]s?|[ae]strof[ae] nov[ae]|(?:nou|no|nov[ae]|nuevo)\\s*p[aà]r[aà]?gra[fp]h?e?|nuevo p[aá]rrafo)${E}[\\s,.;:]*`, "giu");
  const LINE = new RegExp(`[\\s,.;:]*${W}(?:(?:nov[ae]?|nuev[ao])\\s*l[ií]ni?[ae]a?|l[ií]ni?[ae]a? nova|salt de l[ií]ni?[ae]a?|punt i a part|nou? [bv]ers|now [bv]ers|nou [bv]es)${E}[\\s,.;:]*`, "giu");
  function spoken(text, prose) {
    // En un text lligat la frase conserva la puntuació («punt i a part» la tanca amb un punt) i el paràgraf comença en majúscula.
    if (prose) {
      const close = (gap) => (command) => {
        const [before] = command.match(/^[\s,.;:]*/);
        const mark = /punt i a part/i.test(command) ? "." : before.replace(/[\s,]/g, "").slice(0, 1);
        return mark + gap;
      };
      return text.replace(STANZA, close("\n\n")).replace(LINE, close("\n")).replace(/\n\n\n+/g, "\n\n")
        .replace(/([?!…])\.\n/g, "$1\n").replace(/\n\p{Ll}/gu, (s) => s.toUpperCase());
    }
    return text.replace(STANZA, "\n\n").replace(LINE, "\n").replace(/\n\n\n+/g, "\n\n");
  }

  // ---- Dictat de qualitat: Amazon Transcribe en directe (quan el servidor el dona) ----
  // El servidor signa l'enllaç del WebSocket; el navegador hi envia la veu (PCM 16 kHz) en missatges
  // «event stream» d'AWS i en rep el text mentre es parla. Si no hi és, es fa servir el del navegador.
  const DICTATION_URL = window.MOTFINAL?.dictation || "";
  const canCloud = !!(DICTATION_URL && navigator.mediaDevices?.getUserMedia && window.WebSocket);
  const RATE = 16000;
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const utf8 = new TextEncoder();
  const AUDIO_HEADERS = (() => {
    const parts = [];
    for (const [name, value] of [[":content-type", "application/octet-stream"], [":event-type", "AudioEvent"], [":message-type", "event"]]) {
      const n = utf8.encode(name);
      const v = utf8.encode(value);
      const h = new Uint8Array(1 + n.length + 1 + 2 + v.length);
      h[0] = n.length;
      h.set(n, 1);
      h[1 + n.length] = 7; // cadena
      new DataView(h.buffer).setUint16(2 + n.length, v.length);
      h.set(v, 4 + n.length);
      parts.push(h);
    }
    const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  })();
  function audioEvent(payload) {
    const total = 12 + AUDIO_HEADERS.length + payload.length + 4;
    const buf = new Uint8Array(total);
    const view = new DataView(buf.buffer);
    view.setUint32(0, total);
    view.setUint32(4, AUDIO_HEADERS.length);
    view.setUint32(8, crc32(buf.subarray(0, 8)));
    buf.set(AUDIO_HEADERS, 12);
    buf.set(payload, 12 + AUDIO_HEADERS.length);
    view.setUint32(total - 4, crc32(buf.subarray(0, total - 4)));
    return buf;
  }
  function readEvent(data) {
    const view = new DataView(data);
    const total = view.getUint32(0);
    const headersEnd = 12 + view.getUint32(4);
    const headers = {};
    const text = new TextDecoder();
    let at = 12;
    while (at < headersEnd) {
      const nameLength = view.getUint8(at);
      const name = text.decode(new Uint8Array(data, at + 1, nameLength));
      at += 1 + nameLength;
      const type = view.getUint8(at);
      at += 1;
      if (type === 7 || type === 6) {
        const length = view.getUint16(at);
        headers[name] = type === 7 ? text.decode(new Uint8Array(data, at + 2, length)) : null;
        at += 2 + length;
      } else {
        at += { 0: 0, 1: 0, 2: 1, 3: 2, 4: 4, 5: 8, 8: 8, 9: 16 }[type] ?? 0;
      }
    }
    return { headers, body: text.decode(new Uint8Array(data, headersEnd, total - headersEnd - 4)) };
  }
  // Mostres del micròfon (a la freqüència de l'aparell) → PCM de 16 bits a 16 kHz.
  function toPcm(input, ratio) {
    const length = Math.floor(input.length / ratio);
    const pcm = new Int16Array(length);
    for (let i = 0; i < length; i += 1) {
      const from = Math.floor(i * ratio);
      const to = Math.max(from + 1, Math.min(input.length, Math.floor((i + 1) * ratio)));
      let sum = 0;
      for (let j = from; j < to; j += 1) sum += input[j];
      const v = Math.max(-1, Math.min(1, sum / (to - from)));
      pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
    }
    return new Uint8Array(pcm.buffer);
  }
  class NoCloud extends Error {}
  // Obre el micròfon i la connexió; onText(text, definitiu) i onEnd(motiu) quan es tanca sense demanar-ho.
  // Es grava des del primer moment: el que es diu mentre es connecta es guarda i s'envia tan bon punt es pot.
  async function cloudSession({ onText, onEnd }) {
    // Sense filtres de soroll ni d'eco: retallen la veu i el servei l'entén pitjor.
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true },
    });
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const source = ctx.createMediaStreamSource(stream);
    const node = ctx.createScriptProcessor(4096, 1, 1);
    const ratio = ctx.sampleRate / RATE;
    let socket = null;
    let closing = false;
    let waiting = [];
    node.onaudioprocess = (event) => {
      if (closing) return;
      const chunk = audioEvent(toPcm(event.inputBuffer.getChannelData(0), ratio));
      if (socket?.readyState !== 1) { waiting.push(chunk); return; }
      waiting.forEach((old) => socket.send(old));
      waiting = [];
      socket.send(chunk);
    };
    source.connect(node);
    node.connect(ctx.destination); // sense això alguns navegadors no criden onaudioprocess (la sortida és silenci)
    function release() {
      node.onaudioprocess = null;
      try { source.disconnect(); node.disconnect(); } catch { /* ja desconnectat */ }
      ctx.close().catch(() => undefined);
      stream.getTracks().forEach((t) => t.stop());
    }
    try {
      socket = await connect();
    } catch (error) {
      release();
      throw error;
    }
    async function connect() {
      let response;
      try {
        response = await fetch(DICTATION_URL, {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", "X-Requested-With": window.MOTFINAL?.csrf || "acalpere" },
          body: JSON.stringify({ sample_rate: RATE }),
        });
      } catch {
        throw new NoCloud("xarxa");
      }
      if (!response.ok) throw new NoCloud(String(response.status));
      const { url } = await response.json();
      const opening = new WebSocket(url);
      opening.binaryType = "arraybuffer";
      try {
        await new Promise((resolve, reject) => {
          opening.onopen = resolve;
          opening.onerror = () => reject(new NoCloud("connexió"));
          setTimeout(() => reject(new NoCloud("temps")), 5000);
        });
      } catch (error) {
        try { opening.close(); } catch { /* ja tancat */ }
        throw error;
      }
      return opening;
    }
    socket.onmessage = (message) => {
      const { headers, body } = readEvent(message.data);
      if (headers[":message-type"] === "exception") {
        closing = true;
        release();
        onEnd(`El servei de veu ha fallat (${headers[":exception-type"] || "error"}).`);
        try { socket.close(); } catch { /* ja tancat */ }
        return;
      }
      if (headers[":event-type"] !== "TranscriptEvent") return;
      for (const result of JSON.parse(body).Transcript?.Results || []) {
        const text = result.Alternatives?.[0]?.Transcript || "";
        onText(text, !result.IsPartial);
      }
    };
    socket.onclose = () => {
      release();
      if (!closing) { closing = true; onEnd(""); }
    };
    return {
      stream,
      // Avisa el servei que s'ha acabat i espera (poc) que torni l'últim tros definitiu.
      stop() {
        if (closing) return;
        closing = true;
        release();
        try { waiting.forEach((old) => socket.send(old)); } catch { /* ja tancat */ }
        try { socket.send(audioEvent(new Uint8Array(0))); } catch { /* ja tancat */ }
        setTimeout(() => { try { socket.close(); } catch { /* ja tancat */ } }, 2500);
      },
    };
  }

  /**
   * button: el micròfon · field: input o textarea · meterEl: l'equalitzador (opcional)
   * verses: true per als poemes (s'insereix on hi ha el cursor i s'entenen «nou vers» i «nova estrofa»).
   * isProse: diu si ara el camp és un text lligat (canvia la puntuació de les ordres i la pista, proseHint).
   */
  function attach({ button, field, meterEl = null, verses = false, isProse = () => false, proseHint = "", onChange = () => undefined }) {
    if ((!Recognition && !canCloud) || !button || !field) return null; // sense suport: el botó queda amagat
    button.hidden = false;
    let recognizer = null;
    let wanted = false;
    let heardAny = false;
    let interim = ""; // el que encara no és definitiu
    let base = ""; // text que hi havia abans del cursor en començar a dictar
    let said = ""; // tot el que s'ha dictat (definitiu), tal com ho dona el reconeixedor
    let after = ""; // text després del cursor
    // Les ordres («nova línia», «nova estrofa») s'apliquen a tot el dictat junt: així funcionen encara que el
    // reconeixedor les parteixi en dos trossos o les doni en un tros a part.
    const words = (a, b) => (!b ? a : !a ? b : /[\s\n]$/.test(a) || /^[\s\n]/.test(b) ? a + b : `${a} ${b}`);
    const conv = (t) => (verses ? spoken(t, isProse()) : t);
    let hint = 0;
    let audioOn = false; // el navegador ha obert el micròfon
    let soundOn = false; // hi arriba so (no silenci)
    let late = null; // en aturar el dictat: què hi havia abans de l'última frase
    let cloud = null; // connexió amb Transcribe
    let levels = null; // equalitzador amb el volum real (comparteix el canal del dictat)
    let useCloud = canCloud;
    let restarts = 0;
    const label = button.getAttribute("aria-label") || "Dictar per veu";
    const meterLabel = meterEl?.querySelector(".voice-label");
    const meterText = meterLabel?.textContent || "";

    const glue = (a, b) => {
      if (!b) return a;
      if (!a || /[\s\n]$/.test(a) || /^\n/.test(b)) return a + b;
      return `${a} ${b}`;
    };
    const say = (text) => { if (meterLabel) meterLabel.textContent = text; };
    function show() {
      const live = glue(base, conv(words(said, interim)));
      const tail = after && !/^[\s\n]/.test(after) && live && !/[\s\n]$/.test(live) ? ` ${after}` : after;
      field.value = live + tail;
      const caret = Math.min(live.length, field.value.length);
      try { field.setSelectionRange(caret, caret); } catch { /* camp sense cursor */ }
      field.dispatchEvent(new Event("input", { bubbles: true }));
      onChange();
    }
    // Mentre es dicta no s'obre cap altre canal del micròfon (en alguns mòbils i Safari el reconeixement es
    // quedava sense so i no transcrivia res): l'equalitzador es mou quan el navegador detecta veu.
    function setActive(on) {
      button.setAttribute("aria-pressed", String(on));
      button.classList.toggle("on", on);
      button.title = on ? "Atura el dictat" : label;
      if (meterEl) {
        meterEl.hidden = !on;
        meterEl.classList.remove("live", "speaking");
        if (on) say((isProse() && proseHint) || meterText);
      }
      clearTimeout(hint);
    }
    function finish() {
      // El que s'estava dient quan s'ha tocat el micròfon també es queda escrit.
      if (interim) { said = words(said, interim); interim = ""; }
      show();
    }
    function stop() {
      const draft = cloud && interim ? said : null; // l'última frase encara és un esborrany
      wanted = false;
      cloud?.stop();
      cloud = null;
      levels?.release();
      levels = null;
      setActive(false);
      finish();
      late = draft === null ? null : { said: draft, shown: field.value };
      const r = recognizer;
      recognizer = null;
      try { r?.abort(); } catch { /* ja aturat */ }
    }
    function begin() {
      const r = new Recognition();
      recognizer = r;
      r.lang = "ca-ES";
      r.continuous = true;
      r.interimResults = true;
      r.maxAlternatives = 1;
      r.onaudiostart = () => { audioOn = true; };
      r.onsoundstart = () => { soundOn = true; };
      r.onspeechstart = () => { soundOn = true; meterEl?.classList.add("speaking"); };
      r.onspeechend = () => meterEl?.classList.remove("speaking");
      r.onresult = (event) => {
        if (recognizer !== r) return;
        heardAny = true;
        // Només el que és definitiu i nou s'afegeix (als mòbils els resultats es repeteixen).
        let heard = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          // Només es treuen els espais: si el reconeixedor ja dona un salt de línia, es conserva.
          const piece = event.results[i][0].transcript.replace(/^[ \t]+|[ \t]+$/g, "");
          if (event.results[i].isFinal) said = words(said, piece);
          else heard = words(heard, piece);
        }
        interim = heard;
        show();
      };
      r.onerror = (event) => {
        if (recognizer !== r) return;
        if (event.error === "no-speech" || event.error === "aborted") return; // es torna a engegar a onend
        wanted = false;
        recognizer = null;
        setActive(false);
        finish();
        const why = {
          "not-allowed": "No tinc permís per usar el micròfon. Permet-ho a la configuració del navegador.",
          "service-not-allowed": "Aquest navegador no deixa fer servir el dictat. Prova-ho amb Google Chrome.",
          "audio-capture": "No trobo el micròfon (potser el fa servir una altra aplicació).",
          network: "El dictat necessita connexió amb el servei de veu del navegador (Google Chrome).",
          "language-not-supported": "Aquest navegador no entén el català per dictar.",
        }[event.error] || `El dictat ha fallat (${event.error}).`;
        alert(why);
      };
      r.onend = () => {
        if (recognizer !== r) return;
        if (interim) { said = words(said, interim); interim = ""; show(); }
        if (!wanted) return;
        setTimeout(() => {
          if (!wanted) return;
          try { begin(); } catch { stop(); }
        }, 150);
      };
      r.start();
    }
    // Text de Transcribe: el parcial es va substituint; el definitiu queda escrit.
    function cloudText(text, final) {
      if (!wanted) {
        // En aturar-se arriba la versió bona de l'última frase: substitueix l'esborrany si ningú no ha tocat el camp.
        if (final && late && field.value === late.shown) { said = words(late.said, text.trim()); show(); late = null; }
        return;
      }
      heardAny = true;
      soundOn = true;
      if (final) { said = words(said, text.trim()); interim = ""; } else interim = text.trim();
      show();
    }
    async function startCloud() {
      try {
        const session = await cloudSession({
          onText: cloudText,
          onEnd: (why) => {
            if (!wanted) return;
            cloud = null;
            levels?.release();
            levels = null;
            if (interim) { said = words(said, interim); interim = ""; show(); }
            restarts += 1;
            if (restarts > 3) { stop(); alert(why || "S'ha perdut la connexió amb el servei de veu."); return; }
            setTimeout(() => { if (wanted) startCloud(); }, 300); // es torna a connectar i se segueix dictant
          },
        });
        if (!wanted) { session.stop(); return; }
        cloud = session;
        audioOn = true;
        if (meterEl) levels = meter(meterEl, session.stream);
      } catch (error) {
        if (!wanted) return;
        if (error instanceof NoCloud && Recognition) {
          // Sense servei (en local, o si falla): el reconeixedor del navegador.
          useCloud = false;
          restarts = 0;
      if (!useCloud && noVoiceService) say(NO_SERVICE);
          try { begin(); } catch { stop(); }
          return;
        }
        stop();
        alert(error?.name === "NotAllowedError"
          ? "No tinc permís per usar el micròfon. Permet-ho a la configuració del navegador."
          : "El dictat no ha pogut començar. Torna-ho a provar.");
      }
    }
    button.addEventListener("click", () => {
      if (wanted) return stop();
      const caret = typeof field.selectionStart === "number" && document.activeElement === field ? field.selectionStart : field.value.length;
      base = field.value.slice(0, caret);
      after = field.value.slice(caret);
      said = "";
      interim = "";
      late = null;
      heardAny = false;
      audioOn = false;
      soundOn = false;
      wanted = true;
      setActive(true);
      if (noVoiceService) say(NO_SERVICE);
      // Si no surt res, es diu on és el problema: micròfon tancat, silenci (un altre micròfon) o el servei de veu.
      hint = setTimeout(() => {
        if (!wanted || heardAny) return;
        if (!useCloud && noVoiceService) say(NO_SERVICE);
        else if (!audioOn) say("El navegador no obre el micròfon. Mira que aquesta web hi tingui permís (el cadenat de la barra d'adreces).");
        else if (useCloud) say("Encara no em surt text. Mira que les barres es moguin quan parles; si no es mouen, l'ordinador fa servir un altre micròfon.");
        else if (!soundOn) say("M'arriba silenci: potser l'ordinador fa servir un altre micròfon. Tria el bo a la configuració de so de l'ordinador i del navegador, i torna-hi.");
        else say("Et sento, però el servei de veu del navegador no em torna text. Prova-ho amb Google Chrome.");
      }, 7000);
      if (useCloud) startCloud();
      else try { begin(); } catch { stop(); }
    });
    return { stop, get listening() { return wanted; } };
  }

  return { supported: !!Recognition || canCloud, attach, meter };
})();

// Entorn semàntic del cercador.
window.MotVoice.attach({
  button: document.querySelector("#context-mic"),
  field: document.querySelector("#context"),
});
