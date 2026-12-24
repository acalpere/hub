import { useEffect, useState, useSyncExternalStore } from "react";
import { api, type PhrasalCard, type PhrasalVerb } from "../api";
import type { SpeechLanguage } from "../components/speech";
import { today } from "./logic";

// La llista amb el progrés la comparteixen totes les pàgines de phrasal verbs.
let verbs: PhrasalVerb[] | null = null;
const listeners = new Set<() => void>();
function set(next: PhrasalVerb[]) {
  verbs = next;
  listeners.forEach((notify) => notify());
}
const subscribe = (notify: () => void) => { listeners.add(notify); return () => void listeners.delete(notify); };

/** Els verbs; `null` mentre no han arribat. Es tornen a demanar en obrir cada pàgina, per si s'ha practicat en un altre aparell. */
export function usePhrasalVerbs(): { verbs: PhrasalVerb[] | null; fresh: boolean; error: string } {
  const list = useSyncExternalStore(subscribe, () => verbs);
  const [fresh, setFresh] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let gone = false;
    api.phrasalVerbs().then((next) => { set(next); if (!gone) setFresh(true); }).catch((reason: Error) => { if (!gone) setError(reason.message); });
    return () => { gone = true; };
  }, []);
  return { verbs: list, fresh, error };
}

const setCard = (key: string, card: PhrasalCard) => set((verbs ?? []).map((v) => (v.key === key ? { ...v, card } : v)));

export async function placeVerb(key: string, answer: "no" | "sona" | "si") {
  setCard(key, await api.placePhrasalVerb(key, answer, today()));
}
export async function reviewVerb(key: string, right: boolean) {
  setCard(key, await api.reviewPhrasalVerb(key, right, today()));
}
export async function addVerb(text: string): Promise<PhrasalVerb> {
  const added = await api.addPhrasalVerb(text);
  set([added, ...(verbs ?? [])]);
  return added;
}
export async function removeVerb(key: string) {
  await api.removePhrasalVerb(key);
  set((verbs ?? []).filter((v) => v.key !== key));
}

// Accent de la veu i del reconeixement: es recorda en aquest aparell.
const ACCENT = "phrasal-accent";
export type Accent = Exclude<SpeechLanguage, "ca-ES">;
export function useAccent(): [Accent, (accent: Accent) => void] {
  const [accent, setAccent] = useState<Accent>(() => {
    try { return localStorage.getItem(ACCENT) === "en-US" ? "en-US" : "en-GB"; } catch { return "en-GB"; }
  });
  return [accent, (next) => { setAccent(next); try { localStorage.setItem(ACCENT, next); } catch { /* sense emmagatzematge */ } }];
}
