import { useState, type PointerEvent } from "react";
import { addTerm, asTerm, findTerm, MAX_TERM, useGlossary, type GlossarySection } from "./store";

// La frase on surt el terme, perquè l'explicació sigui la d'aquest context.
function sentenceAround(): string {
  const node = window.getSelection()?.anchorNode;
  const el = node && (node.nodeType === 1 ? (node as Element) : node.parentElement);
  return (el?.closest("p, li, td, figcaption, .bot, article")?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 800);
}

/** Últim botó de la barra de selecció: afegeix el terme al glossari de l'app, o avisa que ja hi és. */
export function GlossaryButton({ section, selected, done }: { section: GlossarySection; selected: string; done: () => void }) {
  const terms = useGlossary(section);
  const [state, setState] = useState<"" | "busy" | "added">("");
  const [note, setNote] = useState("");
  const [reading, setReading] = useState(false);
  const term = asTerm(selected);
  const known = findTerm(terms ?? [], term);
  const keep = (event: PointerEvent) => event.preventDefault(); // no perdre la selecció en tocar

  async function add() {
    if (term.length > MAX_TERM) { setNote("Per al glossari, selecciona només una paraula o una expressió curta."); return; }
    setState("busy");
    setNote("");
    try {
      const added = await addTerm(section, term, { context: sentenceAround() });
      setState("added");
      setNote(added.meaning || "Afegit. L'explicació no s'ha pogut escriure ara: la pots posar al glossari.");
    } catch (reason) {
      setState("");
      setNote((reason as Error).message);
    }
  }

  if (!term) return null;
  return <>
    {state === "added"
      ? <button type="button" className="ghost review-act" onPointerDown={keep} onClick={done}>📖 Afegit ✓</button>
      : known && state !== "busy"
        ? <button type="button" className="ghost review-act gloss-known" aria-expanded={reading} title={known.meaning} onPointerDown={keep} onClick={() => setReading((r) => !r)}>📖 Ja és al glossari</button>
        : <button type="button" className="ghost review-act" disabled={state === "busy"} onPointerDown={keep} onClick={() => void add()}>📖 {state === "busy" ? "Afegint…" : "Al glossari"}</button>}
    {(note || (reading && known)) && <span className="gci-hl-note gloss-note" role="status">{note || <><b>{known!.term}</b>: {known!.meaning || "Encara sense explicació."}</>}</span>}
  </>;
}
