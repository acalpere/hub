import { englishPart } from "../phrasal/parts";
import { useLocation } from "react-router";
import { PopupHighlighter } from "../highlights";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { SavedAnswer } from "../api";
import { ErrorMessage } from "../components/ErrorMessage";
import { EnglishLogo } from "../components/EnglishLogo";
import { RichText } from "../components/RichText";

function SavedDialog({ item, name, onClose, onDelete }: { item: SavedAnswer; name: string; onClose: () => void; onDelete: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(<PopupHighlighter><div className="dlg-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <div className="dlg concept" role="dialog" aria-modal="true" aria-label={item.question}>
      <div className="concept-head"><EnglishLogo name={name} /><button type="button" className="concept-x" aria-label="Tanca" onClick={onClose}>×</button></div>
      <p className="concept-service">Calaix de {name.toLowerCase()}{item.created_at ? ` · ${item.created_at.slice(0, 10)}` : ""}</p>
      <p className="concept-topic">{item.question}</p>
      <div className="concept-chat"><div className="bot"><RichText text={item.answer} /></div></div>
      <p className="need-actions"><button type="button" className="link danger" onClick={onDelete}>Elimina la fitxa</button></p>
    </div>
  </div></PopupHighlighter>, document.body);
}

/** El calaix de sastre de l'apartat obert. */
export function EnglishDrawer() {
  const part = englishPart(useLocation().pathname);
  const [items, setItems] = useState<SavedAnswer[] | null>(null);
  const [open, setOpen] = useState<SavedAnswer | null>(null);
  const [error, setError] = useState("");
  useEffect(() => void part.saved().then(setItems).catch((reason) => setError(reason.message)), [part]);
  async function remove(item: SavedAnswer) {
    if (!confirm("Eliminar aquesta fitxa del calaix?")) return;
    try {
      await part.remove(item.id);
      setItems((current) => current?.filter((saved) => saved.id !== item.id) ?? null);
      setOpen(null);
    } catch (reason) {
      setError((reason as Error).message);
    }
  }
  return <section className="aws gci phrasal">
    <h1>Calaix de sastre</h1>
    <p className="lead">Les respostes que has volgut conservar.</p>
    <ErrorMessage message={error} />
    {items?.length === 0 && <p className="muted">El calaix és buit. Desa una resposta des de l'assistent.</p>}
    <ul className="mini-cards">{items?.map((item) => <li key={item.id} className="mini-card drawer-card"><button type="button" className="mini-open" onClick={() => setOpen(item)}>{item.question}</button><span>{item.answer}</span></li>)}</ul>
    {open && <SavedDialog item={open} name={part.name} onClose={() => setOpen(null)} onDelete={() => void remove(open)} />}
  </section>;
}
