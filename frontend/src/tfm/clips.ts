// Trossos de la memòria (text o figura) que s'adjunten al xat de l'assistent del «Repàs general»,
// com una foto adjunta a Claude. La pàgina de repàs els envia amb un esdeveniment i l'assistent els recull.

export type Clip = { kind: "text"; text: string } | { kind: "figure"; id: string; caption: string; file: string };
export type ClipThen = "text" | "voice"; // si cal preguntar-ho de seguida i com vols la resposta

export const CLIP_EVENT = "tfm-clip";
export const FIGURE_MIME = "application/x-tfm-figure";
export const MAX_CLIP = 1500;

export function sendClip(clip: Clip, then?: ClipThen) {
  window.dispatchEvent(new CustomEvent(CLIP_EVENT, { detail: { clip, then } }));
}

/** Pregunta que va al tutor: la teva (o una per defecte) i, a sota, els trossos adjunts. */
export function withClips(question: string, clips: Clip[]): { sent: string; shown: string } {
  const own = question.trim();
  const base = own || "Explica'm millor això que he seleccionat de la memòria: què vol dir, per què és important al TFM i com ho defensaria davant del tribunal.";
  const parts = clips.map((clip) =>
    clip.kind === "text"
      ? `FRAGMENT SELECCIONAT DE LA MEMÒRIA:\n«${clip.text.slice(0, MAX_CLIP)}»`
      : `FIGURA SELECCIONADA: ${clip.caption}`,
  );
  const labels = clips.map((clip) => (clip.kind === "text" ? `«${short(clip.text, 90)}»` : `Figura ${clip.id}`));
  return {
    sent: `${base}\n\n${parts.join("\n\n")}`,
    shown: `${own || "Explica'm això millor"}\n📎 ${labels.join(" · ")}`,
  };
}

export function short(text: string, n: number) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}
