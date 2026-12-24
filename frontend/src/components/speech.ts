// Lectura en veu alta de les respostes de l'assistent (mode «conversa»): veu catalana del servidor (Polly) o, si no
// n'hi ha, la catalana del sistema.

const synth = typeof window === "undefined" ? undefined : window.speechSynthesis;
export const canSpeak = Boolean(synth) || typeof Audio !== "undefined";

// Veu catalana central: es descarten les valencianes, balears i nord-occidentals; si n'hi ha diverses, es prefereixen
// les naturals o en línia (Google, Microsoft «Natural»/«Online»), que sonen millor.
const NOT_CENTRAL = /valen|ca[-_]va|ca[-_]ba|balear|mallorq|nw|occident/i;
let picked: SpeechSynthesisVoice | undefined;
function voice(): SpeechSynthesisVoice | undefined {
  if (picked) return picked;
  const voices = synth?.getVoices() ?? [];
  const score = (v: SpeechSynthesisVoice) => {
    const lang = v.lang.toLowerCase().replace("_", "-");
    if (!lang.startsWith("ca")) return -1;
    if (NOT_CENTRAL.test(v.lang) || NOT_CENTRAL.test(v.name)) return 0;
    let n = 10;
    if (lang === "ca-es" || lang === "ca") n += 5;
    if (/natural|online|google|neural|premium|enhanced/i.test(v.name)) n += 3;
    return n;
  };
  const best = [...voices].sort((a, b) => score(b) - score(a))[0];
  if (best && score(best) > 0) picked = score(best) >= 10 ? best : undefined;
  return picked ?? (best && score(best) >= 0 ? best : undefined) ?? voices.find((v) => v.lang.toLowerCase().startsWith("es"));
}
if (synth) synth.addEventListener?.("voiceschanged", () => { picked = undefined; });

/** Les explicacions són en català; els phrasal verbs, en anglès britànic o americà. */
export type SpeechLanguage = "ca-ES" | "en-GB" | "en-US";
function englishVoice(language: SpeechLanguage): SpeechSynthesisVoice | undefined {
  const voices = (synth?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().startsWith("en"));
  return voices.find((v) => v.lang.replace("_", "-") === language) ?? voices[0];
}

/** Treu el format (markdown, enllaços, codi) perquè es llegeixi net. */
export function plain(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*#+\s*/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*\|.*\|\s*$/gm, " ")
    .replace(/[*_>#]/g, "")
    .replace(/\n{2,}/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
}

// Trossos per a la veu del servidor (Amazon Polly, veu catalana Arlet): fins a ~1.400 caràcters tallant per frases.
function pieces(text: string, max = 1400): string[] {
  const sentences = plain(text).match(/[^.!?;:]+[.!?;:]*/g)?.map((c) => c.trim()).filter(Boolean) ?? [];
  const out: string[] = [];
  let cur = "";
  for (const s of sentences) {
    for (let i = 0; i < s.length; i += max) {
      const part = s.slice(i, i + max);
      if (cur && cur.length + part.length + 1 > max) { out.push(cur); cur = ""; }
      cur = cur ? `${cur} ${part}` : part;
    }
  }
  if (cur) out.push(cur);
  return out;
}

async function fetchAudio(text: string, signal: AbortSignal, language: SpeechLanguage): Promise<string> {
  const res = await fetch("/api/v1/speech", {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-Requested-With": "acalpere", "Content-Type": "application/json" },
    body: JSON.stringify({ text, language }),
    signal,
  });
  if (!res.ok) throw new Error(`veu ${res.status}`);
  return URL.createObjectURL(await res.blob());
}

// Un sol element d'àudio per a tota la pàgina: es desbloqueja amb un toc (mòbil) i després pot sonar sol.
const player: HTMLAudioElement | undefined = typeof Audio === "undefined" ? undefined : new Audio();
// Una dècima de segon de silenci (WAV de 8 kHz) per desbloquejar l'àudio amb el primer toc.
function silence(): string {
  const n = 800;
  const b = new Uint8Array(44 + n);
  const v = new DataView(b.buffer);
  const tag = (at: number, t: string) => [...t].forEach((c, k) => v.setUint8(at + k, c.charCodeAt(0)));
  tag(0, "RIFF"); v.setUint32(4, 36 + n, true); tag(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true);
  v.setUint16(34, 8, true); tag(36, "data"); v.setUint32(40, n, true); b.fill(128, 44);
  let bin = "";
  b.forEach((x) => { bin += String.fromCharCode(x); });
  return `data:audio/wav;base64,${btoa(bin)}`;
}
let cloudOff = 0; // si el servidor no té veu (en local, o falla), es fa servir la del navegador una estona

/** Llegeix el text en veu alta: amb la veu del servidor i, si no n'hi ha, amb la del navegador. */
export function speak(text: string, onDone: () => void, language: SpeechLanguage = "ca-ES"): () => void {
  if (!player || Date.now() < cloudOff) return speakLocal(text, onDone, language);
  const parts = pieces(text);
  const abort = new AbortController();
  let cancelled = false;
  let local: (() => void) | null = null;
  const urls: string[] = [];
  const next = (i: number, ready: Promise<string>) => {
    if (cancelled) return;
    if (i >= parts.length) return onDone();
    // Mentre sona un tros, es demana el següent perquè no hi hagi silencis.
    const following = i + 1 < parts.length ? fetchAudio(parts[i + 1]!, abort.signal, language) : null;
    following?.catch(() => undefined);
    ready.then((url) => {
      if (cancelled) return;
      urls.push(url);
      player.src = url;
      player.onended = () => next(i + 1, following ?? Promise.resolve(""));
      player.onerror = () => next(i + 1, following ?? Promise.resolve(""));
      return player.play();
    }).catch(() => {
      if (cancelled) return;
      // Sense veu al servidor: la resta es llegeix amb la del navegador.
      cloudOff = Date.now() + 5 * 60_000;
      local = speakLocal(parts.slice(i).join(" "), onDone, language);
    });
  };
  if (parts.length) next(0, fetchAudio(parts[0]!, abort.signal, language));
  else onDone();
  return () => {
    cancelled = true;
    abort.abort();
    player.pause();
    player.onended = null;
    player.onerror = null;
    local?.();
    urls.forEach((u) => URL.revokeObjectURL(u));
  };
}

/** Llegeix el text a trossos amb la veu del navegador (els navegadors tallen les frases molt llargues). */
function speakLocal(text: string, onDone: () => void, language: SpeechLanguage): () => void {
  if (!synth) { onDone(); return () => undefined; }
  synth.cancel();
  const chunks = plain(text).match(/[^.!?;:]+[.!?;:]*/g)?.map((c) => c.trim()).filter(Boolean) ?? [];
  let cancelled = false;
  let i = 0;
  const next = () => {
    if (cancelled) return;
    if (i >= chunks.length) return onDone();
    const u = new SpeechSynthesisUtterance(chunks[i++]);
    const v = language === "ca-ES" ? voice() : englishVoice(language);
    if (v) u.voice = v;
    u.lang = v && !NOT_CENTRAL.test(v.lang) ? v.lang : language;
    u.rate = 1.02;
    u.onend = next;
    u.onerror = next;
    synth.speak(u);
  };
  next();
  return () => { cancelled = true; synth.cancel(); };
}

/** Al mòbil, la veu només es desbloqueja amb un toc: es crida en prémer el botó de conversa. */
export function unlockSpeech() {
  if (player && player.paused) {
    player.src = silence();
    void player.play().catch(() => undefined);
  }
  if (!synth) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  synth.speak(u);
}
