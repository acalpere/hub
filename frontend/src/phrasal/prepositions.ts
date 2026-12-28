import { useEffect, useState } from "react";
import { api, type PrepositionsGuide } from "../api";

let cached: PrepositionsGuide | null = null; // el document no canvia mentre la pàgina és oberta

export function usePrepositions(): { guide: PrepositionsGuide | null; error: string } {
  const [guide, setGuide] = useState(cached);
  const [error, setError] = useState("");
  useEffect(() => {
    if (cached) return;
    let gone = false;
    api.prepositions().then((next) => { cached = next; if (!gone) setGuide(next); }).catch((reason: Error) => { if (!gone) setError(reason.message); });
    return () => { gone = true; };
  }, []);
  return { guide, error };
}

/** Les preguntes en un ordre nou cada vegada. */
export function shuffled<T>(items: T[], random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
