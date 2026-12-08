import { useCallback, useEffect, useState } from "react";
import { api, type GciHighlight } from "../api";
import { architectureBySlug, serviceBySlug } from "./content";
import { NEEDS } from "./needs";

/** Subratllats dels apunts d'AWS. La clau de pàgina és «service:ec2», «arch:…» o «need:…». */
export function useAwsHighlights() {
  const [items, setItems] = useState<GciHighlight[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { api.awsHighlights().then(setItems).catch(() => undefined).finally(() => setLoaded(true)); }, []);
  const add = useCallback(async (page: string, texts: string[]) => {
    for (const text of texts) {
      const created = await api.addAwsHighlight(page, 0, text);
      setItems((current) => [...current, created]);
    }
  }, []);
  const remove = useCallback(async (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
    await api.deleteAwsHighlight(id).catch(() => undefined);
  }, []);
  return { items, loaded, add, remove };
}

export function awsPage(key: string): { name: string; link: string; context: string } {
  const [kind, slug = ""] = key.split(":");
  if (kind === "service") {
    const s = serviceBySlug(slug);
    return { name: s?.name ?? slug, link: `/aws/serveis/${slug}`, context: s ? [s.tagline, s.what, ...(s.concepts ?? []), ...(s.watch ?? [])].filter(Boolean).join(" ") : "" };
  }
  if (kind === "arch") {
    const a = architectureBySlug(slug);
    return { name: a?.name ?? slug, link: `/aws/arquitectures/${slug}`, context: a ? [a.tagline, ...a.flow, a.why, ...a.tradeoffs].join(" ") : "" };
  }
  const n = NEEDS.find((x) => x.slug === slug);
  return { name: n?.name ?? slug, link: `/aws/necessitats/${slug}`, context: n ? `${n.tagline} ${n.what}` : "" };
}

/** Text per al generador de preguntes: cada subratllat amb la pàgina d'on surt i una mica de context. */
export function awsMaterial(items: GciHighlight[], limit = 11500): string {
  const pages = [...new Set(items.map((item) => item.topic))].sort(() => Math.random() - 0.5);
  let out = "";
  for (const key of pages) {
    const page = awsPage(key);
    const lines = items.filter((item) => item.topic === key).map((item) => `SUBRATLLAT: «${item.text}»`).join("\n");
    const full = `[${page.name}]\n${lines}\nContext: ${page.context.slice(0, 1200)}\n\n`;
    const short = `[${page.name}]\n${lines}\n\n`;
    if (out.length + full.length <= limit) out += full;
    else if (out.length + short.length <= limit) out += short;
  }
  return out.trim();
}
