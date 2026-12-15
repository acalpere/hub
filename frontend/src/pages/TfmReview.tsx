import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { api } from "../api";
import { RichText } from "../components/RichText";
import { StudyAssistant } from "../components/StudyAssistant";
import { TfmLogo } from "../components/TfmLogo";
import { HighlightsButton, useHighlightStore } from "../highlights";
import { CHAPTERS, childrenOf } from "../tfm/content";
import { CLIP_EVENT, FIGURE_MIME, MAX_CLIP, sendClip, type Clip, type ClipThen } from "../tfm/clips";
import { MentionedFigures, figuresOf, type TfmFigure } from "../tfm/Figures";
import { CropTool } from "../tfm/CropTool";

/**
 * Repàs general: tota la memòria a l'esquerra i l'assistent a la dreta. Selecciona un tros (o una figura) i
 * prem «Explica-m'ho» (en text o en veu) o «Al xat» per adjuntar-lo i preguntar-hi tu; a l'ordinador també
 * es pot arrossegar al quadre del xat. Al mòbil, les dues meitats són pestanyes.
 */
export function TfmReview() {
  const [pane, setPane] = useState<"memoria" | "xat">("memoria");
  const { setActions } = useHighlightStore();
  const [cropping, setCropping] = useState(false); // «Retalla»: la creueta per marcar un rectangle
  const doc = useRef<HTMLDivElement>(null);
  const stopCrop = useCallback(() => setCropping(false), []);
  const panes = useRef<HTMLDivElement>(null);

  // La pàgina no es mou: les dues meitats omplen la pantalla fins a baix i cadascuna fa scroll per dins.
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.add("review-lock");
    window.scrollTo(0, 0);
    function fit() {
      const el = panes.current;
      if (!el) return;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const top = el.getBoundingClientRect().top + window.scrollY;
      el.style.height = `${Math.max(260, vh - top - 12)}px`;
    }
    fit();
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    const ro = new ResizeObserver(fit);
    ro.observe(document.body);
    return () => {
      html.classList.remove("review-lock");
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
      ro.disconnect();
    };
  }, []);

  // Botons de més a la barra que surt quan selecciones text de la memòria.
  useEffect(() => {
    const keep = (event: React.PointerEvent) => event.preventDefault(); // no perdre la selecció en tocar
    setActions((selected, done) => {
      const go = (then?: ClipThen) => () => {
        const text = selected.slice(0, MAX_CLIP);
        if (text) sendClip({ kind: "text", text }, then);
        window.getSelection()?.removeAllRanges();
        done();
      };
      return <>
        <button type="button" className="ghost review-act" onPointerDown={keep} onClick={go("text")}>Explica-m'ho</button>
        <button type="button" className="ghost review-act" onPointerDown={keep} onClick={go("voice")}>🔊 En veu</button>
        <button type="button" className="ghost review-act" onPointerDown={keep} onClick={go()}>📎 Al xat</button>
      </>;
    });
    return () => setActions(null);
  }, [setActions]);

  // Quan un tros va al xat, al mòbil es passa a la pestanya de l'assistent.
  useEffect(() => {
    const on = () => setPane("xat");
    window.addEventListener(CLIP_EVENT, on);
    return () => window.removeEventListener(CLIP_EVENT, on);
  }, []);

  return (
    <section className={`aws tfm tfm-review show-${pane}`}>
      <header className="review-bar">
        <strong>Repàs general</strong>
        <span className="review-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={pane === "memoria"} onClick={() => setPane("memoria")}>Memòria</button>
          <button type="button" role="tab" aria-selected={pane === "xat"} onClick={() => setPane("xat")}>Assistent</button>
        </span>
        <button type="button" className={`crop-toggle${cropping ? " on" : ""}`} aria-pressed={cropping}
          onClick={() => { setPane("memoria"); setCropping((c) => !c); }}
          title="Marca un rectangle amb la creueta, com una captura de pantalla">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" /></svg>
          Retalla
        </button>
        <span className="review-help">{cropping
          ? <>Arrossega per marcar un rectangle (text i figures). <b>Esc</b> per sortir.</>
          : <>Prem <b>Retalla</b> per marcar un rectangle, o selecciona text i prem <b>Explica-m'ho</b>.</>}</span>
        <HighlightsButton />
      </header>
      <div ref={panes} className="review-panes">
        <div ref={doc} className={`review-doc${cropping ? " cropping" : ""}`} aria-label="Memòria del TFM">
          {CHAPTERS.map((chapter) => (
            <article key={chapter.slug} id={chapter.slug}>
              <h2>{chapter.title}</h2>
              {chapter.text && <RichText text={chapter.text} />}
              <ReviewFigures list={figuresOf(chapter.slug)} drag={!cropping} />
              {childrenOf(chapter.slug).map((section) => (
                <div key={section.slug} id={section.slug} className="review-section">
                  <h3>{section.title}</h3>
                  <RichText text={section.text} />
                  <ReviewFigures list={figuresOf(section.slug)} drag={!cropping} />
                </div>
              ))}
            </article>
          ))}
        </div>
        <div className="review-chat">
          <StudyAssistant inline mode="tfm" storageKey="tfm-repas" label="Assistent del repàs" logo={<TfmLogo />} drawer="/tfm/calaix"
            save={(q, a) => api.saveTfmAnswer(q, a)} placeholder="Pregunta, o adjunta un tros de la memòria…"
            hint="Selecciona qualsevol tros de la memòria (o una figura) i prem «Explica-m'ho», en text o en veu. També pots arrossegar-lo aquí sota i fer-hi la teva pregunta."
            extras={(answer) => <MentionedFigures text={answer} />} />
        </div>
      </div>
      <CropTool on={cropping} area={doc} onDone={stopCrop} />
    </section>
  );
}

function ReviewFigures({ list, drag }: { list: TfmFigure[]; drag: boolean }) {
  if (!list.length) return null;
  return <div className="tfm-figs">{list.map((figure) => {
    const clip: Clip = { kind: "figure", id: figure.id, caption: figure.caption, file: figure.file };
    return (
      <figure key={figure.id} className="tfm-fig review-fig">
        <img src={`/tfm/figures/${figure.file}`} alt={figure.caption} loading="lazy" draggable={drag}
          onDragStart={(e) => { e.dataTransfer.setData(FIGURE_MIME, JSON.stringify(clip)); e.dataTransfer.setData("text/plain", figure.caption); e.dataTransfer.effectAllowed = "copy"; }} />
        <figcaption>{figure.caption}</figcaption>
        <span className="review-fig-acts" data-no-hl="">
          <button type="button" onClick={() => sendClip(clip, "text")}>Explica-m'ho</button>
          <button type="button" onClick={() => sendClip(clip, "voice")}>🔊 En veu</button>
          <button type="button" onClick={() => sendClip(clip)}>📎 Al xat</button>
        </span>
      </figure>
    );
  })}</div>;
}
