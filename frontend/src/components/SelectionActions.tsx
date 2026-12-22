import type { PointerEvent } from "react";
import { MAX_CLIP, sendClip, type ClipThen } from "./clips";

/**
 * Botons de la barra que surt en seleccionar text a qualsevol secció d'estudi (TFM, AWS, GSI i les que vinguin):
 * envien el tros a l'assistent de la pàgina. Els posa StudyAssistant; no cal afegir-los enlloc més.
 */
export function selectionActions(selected: string, done: () => void) {
  const keep = (event: PointerEvent) => event.preventDefault(); // no perdre la selecció en tocar
  const go = (then?: ClipThen) => () => {
    const text = selected.slice(0, MAX_CLIP);
    done();
    if (text) sendClip({ kind: "text", text }, then);
  };
  return <>
    <button type="button" className="ghost review-act" onPointerDown={keep} onClick={go("text")}>Explica-m'ho</button>
    <button type="button" className="ghost review-act" onPointerDown={keep} onClick={go("voice")}>🔊 En veu</button>
    <button type="button" className="ghost review-act" onPointerDown={keep} onClick={go()}>📎 Al xat</button>
  </>;
}
