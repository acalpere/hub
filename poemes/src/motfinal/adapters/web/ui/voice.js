// Dictat per veu (Web Speech API del navegador) i equalitzador del micròfon.
// Es fa servir per a l'entorn semàntic i per als versos del poema. Mentre dicta: botó vermell, equalitzador que es
// mou amb la veu i el text que encara no és definitiu es veu en directe. No s'atura amb les pauses: continua
// escoltant fins que es torna a tocar el micròfon.
window.MotVoice = (() => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let meterBlocked = false; // alguns Android no deixen compartir el micròfon amb el reconeixement

  // Barres que es mouen amb el volum real (o animades, si no es pot llegir el micròfon).
  function meter(element) {
    const bars = [...element.querySelectorAll(".voice-bars span")];
    let stream = null;
    let ctx = null;
    let frame = 0;
    let stopped = false;
    function release() {
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => undefined);
      stream = null;
      ctx = null;
      element.classList.remove("live");
      bars.forEach((bar) => { bar.style.transform = ""; });
    }
    element.hidden = false;
    if (!meterBlocked && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((s) => {
        if (stopped || meterBlocked) return s.getTracks().forEach((t) => t.stop());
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

  // Ordres dites en veu dins del poema.
  function spoken(text) {
    return text
      .replace(/\s*\b(nova estrofa)\b\s*/giu, "\n\n")
      .replace(/\s*\b(nou vers|nova línia|salt de línia)\b\s*/giu, "\n");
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
    let level = null;
    let before = ""; // text abans del cursor (amb el que ja s'ha dictat)
    let after = ""; // text després del cursor
    const label = button.getAttribute("aria-label") || "Dictar per veu";

    const glue = (a, b) => {
      if (!b) return a;
      if (!a || /[\s\n]$/.test(a) || /^\n/.test(b)) return a + b;
      return `${a} ${b}`;
    };
    function show(interim = "") {
      const live = interim ? glue(before, verses ? spoken(interim) : interim) : before;
      const tail = after && !/^[\s\n]/.test(after) && live && !/[\s\n]$/.test(live) ? ` ${after}` : after;
      field.value = (live + tail).slice(0, field.maxLength > 0 ? field.maxLength : undefined);
      const caret = Math.min(live.length, field.value.length);
      try { field.setSelectionRange(caret, caret); } catch { /* camp sense cursor */ }
      onChange();
    }
    function setActive(on) {
      button.setAttribute("aria-pressed", String(on));
      button.classList.toggle("on", on);
      button.title = on ? "Atura el dictat" : label;
      if (on && meterEl) level = meter(meterEl);
      if (!on) { level?.stop(); level = null; }
    }
    function stop() {
      wanted = false;
      setActive(false);
      show();
      recognizer?.stop();
    }
    function begin() {
      const r = new Recognition();
      recognizer = r;
      r.lang = "ca-ES";
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (event) => {
        // Només el que és definitiu i nou s'afegeix (als mòbils els resultats es repeteixen).
        let heard = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const said = event.results[i][0].transcript.trim();
          if (event.results[i].isFinal) before = glue(before, verses ? spoken(said) : said);
          else heard += ` ${said}`;
        }
        show(heard.trim());
      };
      r.onerror = (event) => {
        if (event.error === "no-speech" || event.error === "aborted") return;
        if (event.error === "audio-capture" && !meterBlocked) {
          meterBlocked = true; // l'equalitzador deixa anar el micròfon i el reconeixement torna a començar
          level?.release();
          return;
        }
        wanted = false;
        setActive(false);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          alert("No tinc permís per usar el micròfon. Permet-ho a la configuració del navegador.");
        }
      };
      r.onend = () => {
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
      wanted = true;
      setActive(true);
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
