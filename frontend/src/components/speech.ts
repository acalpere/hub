// Lectura en veu alta de les respostes de l'assistent (mode «conversa»), amb la veu catalana del sistema si n'hi ha.

const synth = typeof window === "undefined" ? undefined : window.speechSynthesis;
export const canSpeak = Boolean(synth);

function voice(): SpeechSynthesisVoice | undefined {
  const voices = synth?.getVoices() ?? [];
  return voices.find((v) => v.lang.toLowerCase().startsWith("ca")) ?? voices.find((v) => v.lang.toLowerCase().startsWith("es"));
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
    u.lang = v?.lang ?? "ca-ES";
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
