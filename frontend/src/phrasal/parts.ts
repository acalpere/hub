import { api, type SavedAnswer } from "../api";

/** Un apartat d'«Anglès»: té el seu assistent, els seus documents, el seu glossari i el seu calaix. */
export interface EnglishPart {
  area: "phrasal" | "prepositions"; // com es diu al servidor (domain/glossary.py) i a l'API
  base: string;
  name: string;
  placeholder: string;
  hint: string;
  starters: string[];
  save: (question: string, answer: string) => Promise<SavedAnswer>;
  saved: () => Promise<SavedAnswer[]>;
  remove: (id: number) => Promise<void>;
}

const drawer = (area: EnglishPart["area"]) => ({
  save: (question: string, answer: string) => api.saveEnglish(area, question, answer),
  saved: () => api.englishSaved(area),
  remove: (id: number) => api.deleteEnglishSaved(area, id),
});

// Un apartat nou s'afegeix aquí (surt sol al menú de la pàgina), amb les seves rutes a App.tsx.
export const ENGLISH: EnglishPart[] = [
  {
    area: "phrasal", base: "/phrasal", name: "Phrasal verbs", ...drawer("phrasal"),
    placeholder: "Quin phrasal verb vols entendre?",
    hint: "Pregunta què vol dir un phrasal verb, quina diferència hi ha entre dos o com diries una cosa en anglès.",
    starters: ["Posa'm tres exemples més", "Amb què es pot confondre?", "Com ho diria de manera més formal?"],
  },
  {
    area: "prepositions", base: "/angles/preposicions", name: "Preposicions", ...drawer("prepositions"),
    placeholder: "Quina preposició no tens clara?",
    hint: "Pregunta si hi va at, in, on, una altra o cap, i per què.",
    starters: ["Posa'm tres exemples més", "Com ho recordo?", "Fes-me una pregunta per practicar"],
  },
];

/** L'apartat de la pàgina oberta. */
export const englishPart = (pathname: string): EnglishPart => ENGLISH.find((p) => pathname === p.base || pathname.startsWith(`${p.base}/`)) ?? ENGLISH[0]!;
