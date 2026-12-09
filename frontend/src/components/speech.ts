// Lectura en veu alta de les respostes de l'assistent (mode «conversa»), amb la veu catalana del sistema si n'hi ha.

const synth = typeof window === "undefined" ? undefined : window.speechSynthesis;
export const canSpeak = Boolean(synth);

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

/** Llegeix el text a trossos (els navegadors tallen les frases molt llargues). Retorna una funció per aturar-ho. */
export function speak(text: string, onDone: () => void): () => void {
  if (!synth) { onDone(); return () => undefined; }
  synth.cancel();
  const chunks = plain(text).match(/[^.!?;:]+[.!?;:]*/g)?.map((c) => c.trim()).filter(Boolean) ?? [];
  let cancelled = false;
  let i = 0;
  const next = () => {
    if (cancelled) return;
    if (i >= chunks.length) return onDone();
    const u = new SpeechSynthesisUtterance(chunks[i++]);
    const v = voice();
    if (v) u.voice = v;
    u.lang = v && !NOT_CENTRAL.test(v.lang) ? v.lang : "ca-ES";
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
  if (!synth) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  synth.speak(u);
}
