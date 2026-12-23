import { useState, type PointerEvent } from "react";
import { MAX_CLIP, sendClip, type ClipThen } from "./clips";

/**
 * Botons de la barra que surt en seleccionar text a qualsevol secció d'estudi (TFM, AWS, GSI i les que vinguin):
 * envien el tros a l'assistent de la pàgina o el desen al calaix de sastre (`save`). Els posa StudyAssistant; no cal afegir-los enlloc més.
 */
export const selectionActions = (save: (text: string) => Promise<boolean>) => function actions(selected: string, done: () => void) {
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
    <SaveSelection key={selected} selected={selected} save={save} done={done} />
  </>;
};

function SaveSelection({ selected, save, done }: { selected: string; save: (text: string) => Promise<boolean>; done: () => void }) {
  const [state, setState] = useState<"" | "busy" | "ok" | "error">("");
  async function go() {
    setState("busy");
    const ok = await save(selected);
    setState(ok ? "ok" : "error");
    if (ok) window.setTimeout(done, 900); // que es vegi que s'ha desat
  }
  return <button type="button" className="ghost review-act" disabled={state === "busy" || state === "ok"} aria-live="polite"
    onPointerDown={(event) => event.preventDefault()} onClick={() => void go()}>
    {state === "ok" ? "Desat ✓" : state === "error" ? "No s'ha desat" : "🗂 Al calaix"}
  </button>;
}
