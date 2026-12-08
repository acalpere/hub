import { useMemo } from "react";
import type { GciHighlight } from "../api";
import { useHighlightStore } from "../highlights";
import { blockForTopic, topicBySlug } from "./content";
import { summaryFor } from "./summaries";

const PREFIX = "/gci/temari/";

/** Subratllats del temari (dels que es fan a qualsevol pàgina): cada un amb el tema i el punt on és. */
export function useHighlights() {
  const store = useHighlightStore();
  const items = useMemo(() => store.items.filter((item) => item.topic.startsWith(PREFIX)).map((item) => {
    const slug = item.topic.slice(PREFIX.length);
    const part = summaryFor(slug)?.parts.findIndex((p) => p.points.some((point) => point.includes(item.text))) ?? -1;
    return { ...item, topic: slug, part };
  }), [store.items]);
  return { items, loaded: store.loaded, remove: store.remove };
}

/** Text que rep el generador de preguntes: cada subratllat amb el seu tema i el resum del punt. */
export function materialFor(items: GciHighlight[], limit = 11500): string {
  const groups = new Map<string, GciHighlight[]>();
  for (const item of items) {
    const key = `${item.topic}|${item.part}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const keys = [...groups.keys()].sort(() => Math.random() - 0.5);
  let out = "";
  for (const key of keys) {
    const list = groups.get(key)!;
    const [slug = "", partText = "0"] = key.split("|");
    const topic = topicBySlug(slug);
    const block = blockForTopic(slug);
    const part = Number(partText);
    const summary = part >= 0 ? summaryFor(slug)?.parts[part] : undefined;
    const chunk = `[Bloc ${block?.number} · Tema ${topic?.number} · ${topic?.title}]${part >= 0 ? ` Punt: ${topic?.subtopics[part] ?? ""}` : ""}\n`
      + list.map((item) => `SUBRATLLAT: «${item.text}»`).join("\n")
      + (summary ? `\nResum del punt: ${summary.points.join(" ")}` : "") + "\n\n";
    if (out.length + chunk.length > limit) {
      const short = chunk.split("\nResum del punt:")[0] + "\n\n";
      if (out.length + short.length <= limit) out += short;
      continue;
    }
    out += chunk;
  }
  return out.trim();
}
