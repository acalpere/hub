// Trossos de text (o figures i retalls de la memòria del TFM) que s'adjunten al xat de l'assistent d'estudi, com una
// foto adjunta a Claude. La barra de selecció els envia amb un esdeveniment i l'assistent de la pàgina els recull.

export type Clip =
  | { kind: "text"; text: string }
  | { kind: "figure"; id: string; caption: string; file: string }
  // Un retall fet amb el rectangle (com una captura): el text que hi cau a dins i, si hi ha un tros de figura, la imatge.
  | { kind: "crop"; text: string; image?: string; label: string };
export type ClipThen = "text" | "voice"; // si cal preguntar-ho de seguida i com vols la resposta

export const CLIP_EVENT = "study-clip";
export const FIGURE_MIME = "application/x-tfm-figure";
export const MAX_CLIP = 1500;

export function sendClip(clip: Clip, then?: ClipThen) {
  window.dispatchEvent(new CustomEvent(CLIP_EVENT, { detail: { clip, then } }));
}

/** Com es veu a la conversa una pregunta amb imatges: la miniatura i el que has escrit tu, sense el text automàtic.
 *  `figures` són fitxers de la memòria; els retalls surten d'`images`. */
export interface Look { text: string; figures: string[] }

/** Pregunta que va al tutor: la teva (o `explain`, la de la secció) i, a sota, els trossos adjunts. `source`: d'on surten. */
export function withClips(question: string, clips: Clip[], explain: string, source: string): { sent: string; shown: string; images: string[]; look?: Look } {
  const own = question.trim();
  const base = own || explain;
  const parts = clips.map((clip) =>
    clip.kind === "text"
      ? `FRAGMENT SELECCIONAT${source ? ` (${source})` : ""}:\n«${clip.text.slice(0, MAX_CLIP)}»`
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
  const figures = clips.flatMap((clip) => (clip.kind === "figure" ? [clip.file] : []));
  // Els adjunts sense imatge (text seleccionat) es continuen dient amb paraules.
  const words = labels.filter((_, i) => { const c = clips[i]!; return c.kind === "text" || (c.kind === "crop" && !c.image); });
  return {
    ...(images.length || figures.length ? { look: { text: [own, words.length ? `📎 ${words.join(" · ")}` : ""].filter(Boolean).join("\n"), figures } } : {}),
    sent: `${base}\n\n${parts.join("\n\n")}`,
    shown: `${own || "Explica'm això millor"}\n📎 ${labels.join(" · ")}`,
    images,
  };
}

/** Retalls que acompanyen una pregunta: els seus o, si només és una continuació, els de fins a FOLLOW_UPS preguntes enrere. */
const FOLLOW_UPS = 3;
export function cropsFor(turns: { role: string; images?: string[]; look?: Look }[], own: string[] = [], look?: Look): { images: string[]; again: boolean } {
  if (own.length) return { images: own.slice(-2), again: false };
  if (look) return { images: [], again: false }; // ara es parla d'una altra figura
  const asked = turns.filter((t) => t.role === "user").slice(-FOLLOW_UPS);
  for (const turn of asked.reverse()) {
    if (turn.images?.length) return { images: turn.images.slice(-2), again: true };
    if (turn.look) break;
  }
  return { images: [], again: false };
}

export function short(text: string, n: number) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}
