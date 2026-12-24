import { MEMORY_ID, META } from "./content";

export interface TfmFigure { id: string; caption: string; section: string; file: string }

const figures = () => META.figures ?? [];
/** On és una figura: a la memòria pujada que val ara o, si no se n'ha pujat cap, amb l'aplicació. */
export const figureSrc = (file: string) => (MEMORY_ID === null ? `/tfm/figures/${file}` : `/api/v1/tfm/memory/${MEMORY_ID}/figures/${file}`);
const src = (figure: TfmFigure) => figureSrc(figure.file);

function Figure({ figure }: { figure: TfmFigure }) {
  return (
    <figure className="tfm-fig">
      <a href={src(figure)} target="_blank" rel="noreferrer" title="Obre la figura a mida completa">
        <img src={src(figure)} alt={figure.caption} loading="lazy" />
      </a>
      <figcaption>{figure.caption}</figcaption>
    </figure>
  );
}

/** Les figures de la memòria que una resposta anomena («Figura 5.3»), en l'ordre en què surten. */
export function MentionedFigures({ text }: { text: string }) {
  const byId = new Map(figures().map((figure) => [figure.id, figure]));
  const ids: string[] = [];
  for (const match of text.matchAll(/Fig(?:ura|\.)\s+(\d+\.\d+)/g)) {
    const id = match[1]!;
    if (byId.has(id) && !ids.includes(id)) ids.push(id);
  }
  if (!ids.length) return null;
  return <div className="tfm-figs">{ids.slice(0, 4).map((id) => <Figure key={id} figure={byId.get(id)!} />)}</div>;
}

export const figuresOf = (section: string) => figures().filter((figure) => figure.section === section);

/** Les figures d'un apartat de la memòria (a les pàgines de capítols). */
export function SectionFigures({ section }: { section: string }) {
  const list = figures().filter((figure) => figure.section === section);
  if (!list.length) return null;
  return <div className="tfm-figs">{list.map((figure) => <Figure key={figure.id} figure={figure} />)}</div>;
}
