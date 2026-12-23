import { short } from "./clips";

/** Una fitxa del calaix de sastre: una sola pregunta i la seva resposta (mai tot el fil). */
export interface DrawerCard { q: string; a: string }
interface TurnLike { role: "user" | "assistant"; text: string; shown?: string }

const MAX_SAVED = 12000; // el que admet el servidor
const asked = (turn?: TurnLike) => (turn?.role === "user" ? turn.shown ?? turn.text : "");

/** La parella que acaba a la resposta `i`, si n'és una. */
export function pairAt(turns: TurnLike[], i: number): DrawerCard | null {
  const q = asked(turns[i - 1]);
  return turns[i]?.role === "assistant" && q ? { q, a: turns[i]!.text } : null;
}

/** L'última pregunta amb resposta: és el que es desa per defecte. */
export function lastPair(turns: TurnLike[]): DrawerCard | null {
  for (let i = turns.length - 1; i > 0; i--) {
    const pair = pairAt(turns, i);
    if (pair) return pair;
  }
  return null;
}

/** Fitxa amb només el text seleccionat; el títol és la pregunta d'on surt o, fora de la conversa, l'apartat de la pàgina. */
export function selectionCard(text: string, turns: TurnLike[], at: Element | null): DrawerCard | null {
  const a = text.trim().slice(0, MAX_SAVED);
  if (!a) return null;
  const turn = at?.closest<HTMLElement>("[data-turn]")?.dataset.turn;
  const i = Number(turn);
  const q = (turn !== undefined && (asked(turns[i]) || asked(turns[i - 1])))
    || at?.closest("details")?.querySelector("summary")?.textContent
    || at?.closest(".dlg:not(.aws-assist)")?.querySelector(".concept-topic, h2, h3")?.textContent
    || at?.closest(".review-section")?.querySelector("h3")?.textContent
    || at?.closest("article")?.querySelector("h2")?.textContent
    || (at?.closest("main") && document.querySelector("main h1")?.textContent)
    || short(a, 90);
  return { q: q.trim().slice(0, 2000), a };
}

/** On comença la selecció (l'element), si n'hi ha. */
export function selectedElement(): Element | null {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const node = sel.getRangeAt(0).startContainer;
  return node.nodeType === 1 ? (node as Element) : node.parentElement;
}
