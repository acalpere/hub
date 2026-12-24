import type { PhrasalExample, PhrasalVerb } from "../api";

export const NEW_PER_DAY = 5;
export const MAX_REVIEWS = 20; // una sessió ha de cabre en uns deu minuts
const KNOWN = 4; // com el servidor (domain/phrasal.py)

export type VerbState = "nou" | "aprenent" | "sabut";
export const STATE_NAMES: Record<VerbState, string> = { nou: "Per mirar", aprenent: "Aprenent", sabut: "Me'l sé" };
export const TYPE_NOTES: Record<PhrasalVerb["type"], string> = {
  S: "Separable: l'objecte pot anar al mig, i si és un pronom hi va sempre (it, me, them).",
  N: "No separable: l'objecte va sempre al final.",
  I: "No porta objecte directe.",
};
export const GROUPS: { key: string; name: string; note: string }[] = [
  { key: "up", name: "up", note: "Sovint vol dir completar, aparèixer o augmentar: use up, show up, turn up." },
  { key: "out", name: "out", note: "Sovint alguna cosa surt a la llum, s'acaba o es reparteix: find out, sell out, hand out." },
  { key: "off", name: "off", note: "Sovint separa, atura o allunya: call off, turn off, set off." },
  { key: "down", name: "down", note: "Sovint baixa, falla o es redueix: slow down, break down, cut down on." },
  { key: "on", name: "on", note: "Sovint l'acció continua, o alguna cosa es posa en marxa: carry on, turn on." },
  { key: "in", name: "in", note: "Sovint vol dir entrar o participar: check in, join in, fit in." },
  { key: "back", name: "back", note: "Vol dir tornar, a un lloc o a algú: come back, give back, call back." },
  { key: "away", name: "away", note: "Vol dir lluny o fora de la vista: go away, throw away, put away." },
  { key: "over", name: "over", note: "Sovint vol dir repassar, superar o passar d'un lloc a un altre: go over, get over, come over." },
  { key: "altres", name: "Altres", note: "for, into, with, through… Aquí val més aprendre'ls d'un en un." },
];

/** El dia d'avui a l'aparell (no en UTC): AAAA-MM-DD. */
export function today(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function stateOf(verb: PhrasalVerb): VerbState {
  return !verb.card ? "nou" : verb.card.box >= KNOWN ? "sabut" : "aprenent";
}

/** El que toca avui: els repassos que han vençut i, fins a completar els cinc del dia, verbs nous. */
export function sessionFor(verbs: PhrasalVerb[], day: string, extraNew = 0): PhrasalVerb[] {
  const due = verbs.filter((v) => v.card && v.card.due <= day && (v.card.seen > 0 || v.card.box >= KNOWN))
    .sort((a, b) => a.card!.due.localeCompare(b.card!.due)).slice(0, MAX_REVIEWS);
  const started = verbs.filter((v) => v.card?.started === day).length;
  const room = extraNew || Math.max(0, NEW_PER_DAY - started);
  // Primer els que has dit que no saps o que et sonen; després, els que encara no has mirat.
  const fresh = verbs.filter((v) => (v.card ? v.card.seen === 0 && v.card.box < KNOWN : true));
  fresh.sort((a, b) => Number(!a.card) - Number(!b.card));
  return [...due, ...fresh.slice(0, room)];
}

export const plainExample = (en: string) => en.replace(/[[\]]/g, "");
/** Trossos de la frase: `mark` són les paraules del verb. */
export function parts(en: string): { text: string; mark: boolean }[] {
  return en.split(/(\[[^\]]+\])/).filter(Boolean).map((t) => (t.startsWith("[") ? { text: t.slice(1, -1), mark: true } : { text: t, mark: false }));
}
const answerOf = (example: PhrasalExample) => parts(example.en).filter((p) => p.mark).map((p) => p.text).join(" ").toLowerCase();

const wordsOf = (text: string) => text.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z' ]+/g, " ").split(/\s+/).filter(Boolean);
const PRONOUNS = ["it", "me", "him", "us", "them"];
// «I found out it was closed»: aquí «it» comença una altra frase i no és l'objecte del verb.
const CLAUSE = ["is", "was", "has", "had", "will", "would", "can", "could", "does", "did", "isn't", "wasn't", "doesn't", "didn't"];
const BLOCKERS = [...PRONOUNS, "you", "her", "the", "a", "an", "my", "your", "his", "our", "their"];

/** El verb surt a la frase? `order`: hi és, però l'objecte no va on toca. */
export function heardVerb(verb: PhrasalVerb, said: string): "ok" | "order" | "no" {
  const words = wordsOf(said);
  const particles = verb.verb.split(" ").slice(1);
  let result: "ok" | "order" | "no" = "no";
  words.forEach((word, at) => {
    if (result === "ok" || !verb.forms.includes(word)) return;
    let here = at;
    let middle: string[] = [];
    for (const [n, particle] of particles.entries()) {
      const next = words.slice(here + 1, here + (n ? 2 : 6)).indexOf(particle);
      if (next < 0) return;
      if (!n) middle = words.slice(here + 1, here + 1 + next);
      here += 1 + next;
    }
    const after = words[here + 1] ?? "";
    const wrong = verb.type === "S" ? !middle.length && PRONOUNS.includes(after) && !CLAUSE.includes(words[here + 2] ?? "") : middle.some((w) => BLOCKERS.includes(w));
    result = wrong ? "order" : "ok";
  });
  return result;
}

/** El que s'escriu al buit: les paraules exactes, la frase sencera, o el verb en una altra forma. */
export function checkGap(verb: PhrasalVerb, example: PhrasalExample, typed: string): "ok" | "form" | "no" {
  const said = wordsOf(typed).join(" ");
  if (said === answerOf(example) || said === wordsOf(plainExample(example.en)).join(" ")) return "ok";
  return heardVerb(verb, typed) === "no" ? "no" : "form";
}

/** Quatre significats per triar, amb el bo entre ells. */
export function optionsFor(verb: PhrasalVerb, verbs: PhrasalVerb[], random = Math.random): PhrasalVerb[] {
  const others = verbs.filter((v) => v.key !== verb.key && v.meaning !== verb.meaning);
  const picked: PhrasalVerb[] = [];
  while (picked.length < 3 && others.length) picked.push(...others.splice(Math.floor(random() * others.length), 1));
  picked.splice(Math.floor(random() * (picked.length + 1)), 0, verb);
  return picked;
}

/** Els verbs que convé fer sortir a la conversa: els que s'estan aprenent i, si en falten, els que venen. */
export function talkVerbs(verbs: PhrasalVerb[], count = 6): PhrasalVerb[] {
  const learning = verbs.filter((v) => stateOf(v) === "aprenent").sort((a, b) => (b.card!.started ?? "").localeCompare(a.card!.started ?? ""));
  return [...learning, ...verbs.filter((v) => stateOf(v) === "nou")].slice(0, count);
}
