import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { api, type GciHighlight } from "./api";
import { HighlightZone } from "./components/TextHighlighter";

/**
 * Subratllats a qualsevol pàgina del hub. Es desen al servidor (i en una còpia local per veure'ls a l'instant) i
 * es queden fins que l'usuari els treu. `topic` és el camí de la pàgina, p. ex. /aws/serveis/ec2.
 */
interface Store {
  items: GciHighlight[];
  loaded: boolean;
  add: (page: string, texts: string[]) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

const CACHE = "highlights-cache-v1";
const Ctx = createContext<Store>({ items: [], loaded: false, add: async () => undefined, remove: async () => undefined });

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
  const add = useCallback(async (page: string, texts: string[]) => {
    for (const text of texts) {
      const created = await api.addHighlight(page, text);
      setItems((current) => [...current, created]);
    }
  }, []);
  const remove = useCallback(async (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
    await api.deleteHighlight(id).catch(() => undefined);
  }, []);
  const value = useMemo(() => ({ items, loaded, add, remove }), [items, loaded, add, remove]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useHighlightStore = () => useContext(Ctx);

/** Els subratllats de la pàgina on ets (o d'una altra, si se'n dona el camí). */
export function usePageHighlights(page?: string) {
  const { pathname } = useLocation();
  const store = useHighlightStore();
  const key = page ?? pathname;
  return store.items.filter((item) => item.topic === key);
}

/** Embolcalla el contingut de totes les pàgines: s'hi pot subratllar qualsevol text. */
export function PageHighlighter({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const store = useHighlightStore();
  const mine = useMemo(() => store.items.filter((item) => item.topic === pathname), [store.items, pathname]);
  return <HighlightZone items={mine} onAdd={(texts) => store.add(pathname, texts)} onRemove={(id) => void store.remove(id)}>{children}</HighlightZone>;
}
