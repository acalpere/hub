import { useMemo } from "react";
import type { GciHighlight } from "../api";
import { useHighlightStore } from "../highlights";
import { architectureBySlug, serviceBySlug } from "./content";
import { NEEDS } from "./needs";

/** Subratllats dels apunts d'AWS (dels de qualsevol pàgina), amb la clau «service:ec2», «arch:…» o «need:…». */
export function useAwsHighlights() {
  const store = useHighlightStore();
  const items = useMemo(() => store.items.flatMap((item) => {
    const key = pageKey(item.topic);
    return key ? [{ ...item, topic: key }] : [];
  }), [store.items]);
  return { items, loaded: store.loaded, remove: store.remove };
}

const KINDS: Record<string, string> = { serveis: "service", arquitectures: "arch", necessitats: "need" };
function pageKey(path: string): string | null {
  const [, root, section, slug] = path.split("/");
  const kind = section ? KINDS[section] : undefined;
  return root === "aws" && kind && slug ? `${kind}:${slug}` : null;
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
