// Trossos de la memòria (text o figura) que s'adjunten al xat de l'assistent del «Repàs general»,
// com una foto adjunta a Claude. La pàgina de repàs els envia amb un esdeveniment i l'assistent els recull.

export type Clip =
  | { kind: "text"; text: string }
  | { kind: "figure"; id: string; caption: string; file: string }
  // Un retall fet amb el rectangle (com una captura): el text que hi cau a dins i, si hi ha un tros de figura, la imatge.
  | { kind: "crop"; text: string; image?: string; label: string };
export type ClipThen = "text" | "voice"; // si cal preguntar-ho de seguida i com vols la resposta

export const CLIP_EVENT = "tfm-clip";
export const FIGURE_MIME = "application/x-tfm-figure";
export const MAX_CLIP = 1500;

export function sendClip(clip: Clip, then?: ClipThen) {
  window.dispatchEvent(new CustomEvent(CLIP_EVENT, { detail: { clip, then } }));
}

/** Pregunta que va al tutor: la teva (o una per defecte) i, a sota, els trossos adjunts. */
export function withClips(question: string, clips: Clip[]): { sent: string; shown: string; images: string[] } {
  const own = question.trim();
  const base = own || "Explica'm millor això que he seleccionat de la memòria: què vol dir, per què és important al TFM i com ho defensaria davant del tribunal.";
  const parts = clips.map((clip) =>
    clip.kind === "text"
      ? `FRAGMENT SELECCIONAT DE LA MEMÒRIA:\n«${clip.text.slice(0, MAX_CLIP)}»`
      : clip.kind === "crop"
        ? [
            "RETALL DE LA MEMÒRIA (el que he marcat amb un rectangle):",
            clip.text ? `«${clip.text.slice(0, MAX_CLIP)}»` : "",
            clip.image ? `(T'adjunto la imatge retallada de: ${clip.label}.)` : "",
          ].filter(Boolean).join("\n")
        : `FIGURA SELECCIONADA: ${clip.caption}`,
  );
  const labels = clips.map((clip) =>
    clip.kind === "text" ? `«${short(clip.text, 90)}»` : clip.kind === "crop" ? `Retall: ${short(clip.text || clip.label, 80)}` : `Figura ${clip.id}`);
  const images = clips.flatMap((clip) => (clip.kind === "crop" && clip.image ? [clip.image.replace(/^data:image\/png;base64,/, "")] : []));
  return {
    sent: `${base}\n\n${parts.join("\n\n")}`,
    shown: `${own || "Explica'm això millor"}\n📎 ${labels.join(" · ")}`,
    images,
  };
}

export function short(text: string, n: number) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}
