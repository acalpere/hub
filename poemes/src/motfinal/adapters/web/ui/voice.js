// Dictat per veu (Web Speech API del navegador) i equalitzador del micròfon.
// Es fa servir per a l'entorn semàntic i per als versos del poema. Mentre dicta: botó vermell, equalitzador que es
// mou amb la veu i el text que encara no és definitiu es veu en directe. No s'atura amb les pauses: continua
// escoltant fins que es torna a tocar el micròfon.
window.MotVoice = (() => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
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
  const STANZA = new RegExp(`[\\s,.;:]*${W}nova estrofa${E}[\\s,.;:]*`, "giu");
  const LINE = new RegExp(`[\\s,.;:]*${W}(?:nova l[ií]nia|l[ií]nia nova|salt de l[ií]nia|punt i a part|nou? [bv]ers|now [bv]ers|nou [bv]es)${E}[\\s,.;:]*`, "giu");
  function spoken(text) {
    return text.replace(STANZA, "\n\n").replace(LINE, "\n").replace(/\n\n\n+/g, "\n\n");
  }

  /**
   * button: el micròfon · field: input o textarea · meterEl: l'equalitzador (opcional)
   * verses: true per als poemes (s'insereix on hi ha el cursor i s'entenen «nou vers» i «nova estrofa»).
   */
  function attach({ button, field, meterEl = null, verses = false, onChange = () => undefined }) {
    if (!Recognition || !button || !field) return null; // sense suport: el botó queda amagat
    button.hidden = false;
    let recognizer = null;
    let wanted = false;
    let heardAny = false;
    let interim = ""; // el que encara no és definitiu
    let before = ""; // text abans del cursor (amb el que ja s'ha dictat)
    let after = ""; // text després del cursor
    let hint = 0;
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
      const live = interim ? glue(before, verses ? spoken(interim) : interim) : before;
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
        if (on) say(meterText);
      }
      clearTimeout(hint);
    }
    function finish() {
      // El que s'estava dient quan s'ha tocat el micròfon també es queda escrit.
      if (interim) { before = glue(before, verses ? spoken(interim) : interim); interim = ""; }
      show();
    }
    function stop() {
      wanted = false;
      setActive(false);
      finish();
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
      r.onspeechstart = () => meterEl?.classList.add("speaking");
      r.onspeechend = () => meterEl?.classList.remove("speaking");
      r.onresult = (event) => {
        if (recognizer !== r) return;
        heardAny = true;
        // Només el que és definitiu i nou s'afegeix (als mòbils els resultats es repeteixen).
        let heard = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const said = event.results[i][0].transcript.trim();
          if (event.results[i].isFinal) before = glue(before, verses ? spoken(said) : said);
          else heard += ` ${said}`;
        }
        interim = heard.trim();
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
        if (interim) { before = glue(before, verses ? spoken(interim) : interim); interim = ""; show(); }
        if (!wanted) return;
        setTimeout(() => {
          if (!wanted) return;
          try { begin(); } catch { stop(); }
        }, 150);
      };
      r.start();
    }
    button.addEventListener("click", () => {
      if (wanted) return stop();
      const caret = typeof field.selectionStart === "number" && document.activeElement === field ? field.selectionStart : field.value.length;
      before = field.value.slice(0, caret);
      after = field.value.slice(caret);
      interim = "";
      heardAny = false;
      wanted = true;
      setActive(true);
      hint = setTimeout(() => { if (wanted && !heardAny) say("Encara no t'entenc… parla a prop del micròfon; si no surt res, mira que el navegador tingui permís de micròfon."); }, 7000);
      try { begin(); } catch { stop(); }
    });
    return { stop, get listening() { return wanted; } };
  }

  return { supported: !!Recognition, attach, meter };
})();

// Entorn semàntic del cercador.
window.MotVoice.attach({
  button: document.querySelector("#context-mic"),
  field: document.querySelector("#context"),
});
