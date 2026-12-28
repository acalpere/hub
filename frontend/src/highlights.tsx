import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router";
import { api, type GciHighlight } from "./api";
import { HighlightZone } from "./components/TextHighlighter";
import { GlossaryButton } from "./glossary/GlossaryButton";
import { glossaryOf } from "./glossary/store";

/**
 * Subratllats a qualsevol pàgina del hub. Es desen al servidor (i en una còpia local per veure'ls a l'instant) i
 * es queden fins que l'usuari els treu. `topic` és el camí de la pàgina, p. ex. /aws/serveis/ec2.
 */
type SelectionActions = ((selected: string, done: () => void) => ReactNode) | null;

interface Store {
  items: GciHighlight[];
  loaded: boolean;
  add: (page: string, text: string, part: number) => Promise<void>;
  remove: (id: number) => Promise<void>;
  // Botons de més a la barra de selecció (els posa l'assistent de les seccions d'estudi).
  actions: SelectionActions;
  setActions: (actions: SelectionActions) => void;
}

const CACHE = "highlights-cache-v1";
const Ctx = createContext<Store>({ items: [], loaded: false, add: async () => undefined, remove: async () => undefined, actions: null, setActions: () => undefined });

function cached(): GciHighlight[] {
  try { return JSON.parse(localStorage.getItem(CACHE) || "[]"); } catch { return []; }
}

export function HighlightsProvider({ active, children }: { active: boolean; children: ReactNode }) {
  const [items, setItems] = useState<GciHighlight[]>(() => (active ? cached() : []));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!active) { setItems([]); return; }
    api.highlights().then(setItems).catch(() => undefined).finally(() => setLoaded(true));
  }, [active]);
  useEffect(() => { try { localStorage.setItem(CACHE, JSON.stringify(items)); } catch { /* sense emmagatzematge */ } }, [items]);
  const add = useCallback(async (page: string, text: string, part: number) => {
    const created = await api.addHighlight(page, text, part);
    setItems((current) => [...current, created]);
  }, []);
  const remove = useCallback(async (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
    await api.deleteHighlight(id).catch(() => undefined);
  }, []);
  const [actions, setActionsState] = useState<SelectionActions>(null);
  const setActions = useCallback((next: SelectionActions) => setActionsState(() => next), []);
  const value = useMemo(() => ({ items, loaded, add, remove, actions, setActions }), [items, loaded, add, remove, actions, setActions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useHighlightStore = () => useContext(Ctx);

/** Botons de la barra de selecció: els de l'assistent i, al final, el del glossari de l'app d'estudi on ets. */
function useSelectionActions(): SelectionActions {
  const { pathname } = useLocation();
  const { actions } = useHighlightStore();
  const section = glossaryOf(pathname);
  if (!section) return actions;
  return (selected, done) => <>{actions?.(selected, done)}<GlossaryButton key={selected} section={section} selected={selected} done={done} /></>;
}

/** Els subratllats de la pàgina on ets (o d'una altra, si se'n dona el camí). */
export function usePageHighlights(page?: string) {
  const { pathname } = useLocation();
  const store = useHighlightStore();
  const key = page ?? pathname;
  return store.items.filter((item) => item.topic === key);
}

/** Subratllats de les respostes de l'assistent: es desen amb la pàgina on l'has obert i «#assistent». */
export const ASSISTANT = "#assistent";
/** Subratllats del text d'una finestra (una llei, una fitxa del calaix, «Més detalls»…): la pàgina i «#finestra». */
const POPUP = "#finestra";

function PanelHighlighter({ suffix, name, children }: { suffix: string; name: string; children: ReactNode }) {
  const { pathname } = useLocation();
  const store = useHighlightStore();
  const topic = `${pathname}${suffix}`;
  const actions = useSelectionActions();
  const mine = useMemo(() => store.items.filter((item) => item.topic === topic), [store.items, topic]);
  return <HighlightZone contents name={name} items={mine} actions={actions} onAdd={(text, part) => store.add(topic, text, part)} onRemove={(id) => void store.remove(id)}>{children}</HighlightZone>;
}
export const AssistantHighlighter = ({ children }: { children: ReactNode }) => <PanelHighlighter suffix={ASSISTANT} name="assist-hl">{children}</PanelHighlighter>;
/** Embolcalla tota la finestra (el «dlg-backdrop»): qualsevol text de dins té la mateixa barra que la pàgina. */
export const PopupHighlighter = ({ children }: { children: ReactNode }) => <PanelHighlighter suffix={POPUP} name="popup-hl">{children}</PanelHighlighter>;

/** Embolcalla el contingut de totes les pàgines: s'hi pot subratllar qualsevol text. */
export function PageHighlighter({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const store = useHighlightStore();
  const actions = useSelectionActions();
  const mine = useMemo(() => store.items.filter((item) => item.topic === pathname), [store.items, pathname]);
  return <HighlightZone items={mine} actions={actions} onAdd={(text, part) => store.add(pathname, text, part)} onRemove={(id) => void store.remove(id)}>{children}</HighlightZone>;
}

// Nom llegible de la pàgina on és el subratllat, a partir del camí (p. ex. /gci/temari/xarxes → «GSI · Temari · Xarxes»).
const SECTIONS: Record<string, string> = { gci: "GSI", aws: "AWS", tfm: "TFM", phrasal: "Phrasal verbs", angles: "Anglès", cyrano: "Cyrano" };
export function pageLabel(topic: string): string {
  const [path = "", hash] = topic.split("#");
  const parts = path.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
  const words = parts.map((part, i) => (i === 0 && SECTIONS[part]) || part.replace(/[-_]+/g, " ").replace(/^\p{L}/u, (c) => c.toUpperCase()));
  if (!words.length) words.push("Inici");
  if (hash === ASSISTANT.slice(1)) words.push("Respostes de l'assistent");
  if (hash === POPUP.slice(1)) words.push("Finestra");
  return words.join(" · ");
}
const pageOf = (topic: string) => topic.split("#")[0] ?? topic;

/** Finestra amb tots els subratllats: es poden revisar, anar-hi i treure (s'esborren també del text). */
export function HighlightsDialog({ onClose }: { onClose: () => void }) {
  const { pathname } = useLocation();
  const { items, remove } = useHighlightStore();
  const here = items.filter((item) => pageOf(item.topic) === pathname);
  const [scope, setScope] = useState<"here" | "all">(here.length ? "here" : "all");
  const shown = scope === "here" ? here : items;
  const groups = useMemo(() => {
    const byPage = new Map<string, GciHighlight[]>();
    for (const item of shown) byPage.set(item.topic, [...(byPage.get(item.topic) ?? []), item]);
    // La pàgina on ets, primer; després, la resta per ordre alfabètic.
    return [...byPage.entries()].sort(([a], [b]) => (a === pathname ? -1 : b === pathname ? 1 : pageLabel(a).localeCompare(pageLabel(b), "ca")));
  }, [shown, pathname]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div className="dlg-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="dlg hl-list-dlg" role="dialog" aria-modal="true" aria-label="Els meus subratllats" data-no-hl="">
        <div className="concept-head">
          <strong className="hl-list-title"><span className="gci-hl-swatch" aria-hidden="true" /> Els meus subratllats</strong>
          <button type="button" className="concept-x" aria-label="Tanca" onClick={onClose}>×</button>
        </div>
        <div className="hl-list-scope" role="group" aria-label="Quins subratllats">
          <button type="button" aria-pressed={scope === "here"} onClick={() => setScope("here")}>Aquesta pàgina ({here.length})</button>
          <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>Tots ({items.length})</button>
        </div>
        <div className="hl-list-body">
          {groups.length === 0 && <p className="muted">{scope === "here" ? "En aquesta pàgina encara no has subratllat res." : "Encara no has subratllat res."} Selecciona una frase i prem <b>Subratlla</b>.</p>}
          {groups.map(([page, list]) => (
            <section key={page} className="hl-list-group">
              {(scope === "all" || page !== pathname) && <h3>{page === pathname ? "Aquesta pàgina" : pageOf(page) === pathname ? pageLabel(page) : <Link to={pageOf(page)} onClick={onClose}>{pageLabel(page)} →</Link>}</h3>}
              <ul>
                {list.map((item) => (
                  <li key={item.id}>
                    <span className="hl-list-text">{item.text}{item.part > 1 && <small className="hl-list-nth"> · {item.part}a vegada a la pàgina</small>}</span>
                    <button type="button" className="hl-list-remove" aria-label={`Treu el subratllat «${item.text.slice(0, 40)}»`} title="Treu el subratllat" onClick={() => void remove(item.id)}>Treu</button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Botó flotant (al costat del «?») que obre la llista de subratllats. */
export function HighlightsButton() {
  const { items } = useHighlightStore();
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="hl-fab" aria-label={`Els meus subratllats (${items.length})`} title="Els meus subratllats" onClick={() => setOpen(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h7M14.5 4.5l5 5L10 19l-5 .5.5-5z" /></svg>
      {items.length > 0 && <span className="hl-fab-count">{items.length > 99 ? "99+" : items.length}</span>}
    </button>
    {open && <HighlightsDialog onClose={() => setOpen(false)} />}
  </>;
}
