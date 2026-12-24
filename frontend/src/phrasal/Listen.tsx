import { useEffect, useRef, useState } from "react";
import type { PhrasalExample } from "../api";
import { canSpeak, speak, unlockSpeech } from "../components/speech";
import { parts } from "./logic";
import { useAccent, type Accent } from "./store";

/** Llegeix una frase en anglès; en desmuntar-se, calla. */
export function useEnglish(accent: Accent) {
  const [speaking, setSpeaking] = useState(false);
  const silence = useRef<() => void>(() => undefined);
  function stop() {
    silence.current();
    silence.current = () => undefined;
    setSpeaking(false);
  }
  function say(text: string) {
    stop();
    unlockSpeech();
    setSpeaking(true);
    silence.current = speak(text, () => setSpeaking(false), accent);
  }
  useEffect(() => () => silence.current(), []);
  return { say, stop, speaking };
}

export function Listen({ text, accent, label = "Escolta" }: { text: string; accent: Accent; label?: string }) {
  const english = useEnglish(accent);
  if (!canSpeak) return null;
  return <button type="button" className="ghost" onClick={() => (english.speaking ? english.stop() : english.say(text))}>{english.speaking ? "■ Atura" : `▶ ${label}`}</button>;
}

export function AccentPicker({ value, onChange }: { value: ReturnType<typeof useAccent>[0]; onChange: ReturnType<typeof useAccent>[1] }) {
  return <label className="pv-accent">Accent <select value={value} onChange={(event) => onChange(event.target.value as Accent)}>
    <option value="en-GB">britànic</option>
    <option value="en-US">americà</option>
  </select></label>;
}

export function English({ en, gap = false }: { en: string; gap?: boolean }) {
  return <span lang="en">{parts(en).map((p, i) => (p.mark ? (gap ? <span key={i} className="pv-gap" aria-label="buit">{p.text.replace(/\S+/g, "____")}</span> : <mark key={i} className="pv-mark">{p.text}</mark>) : p.text))}</span>;
}

export function Example({ example }: { example: PhrasalExample }) {
  return <p className="pv-example"><English en={example.en} /><span>{example.ca}</span></p>;
}
