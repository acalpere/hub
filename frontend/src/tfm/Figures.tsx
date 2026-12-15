import { META } from "./content";

export interface TfmFigure { id: string; caption: string; section: string; file: string }

const FIGURES = ((META as { figures?: TfmFigure[] }).figures ?? []) as TfmFigure[];
const byId = new Map(FIGURES.map((figure) => [figure.id, figure]));
const src = (figure: TfmFigure) => `/tfm/figures/${figure.file}`;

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
  const ids: string[] = [];
  for (const match of text.matchAll(/Fig(?:ura|\.)\s+(\d+\.\d+)/g)) {
    const id = match[1]!;
    if (byId.has(id) && !ids.includes(id)) ids.push(id);
  }
  if (!ids.length) return null;
  return <div className="tfm-figs">{ids.slice(0, 4).map((id) => <Figure key={id} figure={byId.get(id)!} />)}</div>;
}

export const figuresOf = (section: string) => FIGURES.filter((figure) => figure.section === section);

/** Les figures d'un apartat de la memòria (a les pàgines de capítols). */
export function SectionFigures({ section }: { section: string }) {
  const list = FIGURES.filter((figure) => figure.section === section);
  if (!list.length) return null;
  return <div className="tfm-figs">{list.map((figure) => <Figure key={figure.id} figure={figure} />)}</div>;
}
