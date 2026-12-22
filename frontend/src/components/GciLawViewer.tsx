import { PopupHighlighter } from "../highlights";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LAWS, LAW_GROUPS, lawBySlug, loadLaw, officialUrl, type LawBlock, type LawRef, type LawText } from "../gci/normes";

type Request = { law: string; articles?: string[] };
const LawContext = createContext<(request: Request) => void>(() => undefined);

/** Obre la finestra de normativa: tota la norma o només uns articles. */
export function useOpenLaw() {
  return useContext(LawContext);
}

export function GciLawProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  return <LawContext.Provider value={setRequest}>
    {children}
    {request && <LawViewer key={`${request.law}:${request.articles?.join(",") ?? ""}`} initial={request} onClose={() => setRequest(null)} />}
  </LawContext.Provider>;
}

const norm = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Ressalta les coincidències sense tenir en compte accents ni majúscules. */
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const folded = norm(text);
  const needle = norm(query);
  const parts: ReactNode[] = [];
  let from = 0;
  for (let index = folded.indexOf(needle); index >= 0 && needle; index = folded.indexOf(needle, index + needle.length)) {
    if (index > from) parts.push(text.slice(from, index));
    parts.push(<mark key={index}>{text.slice(index, index + needle.length)}</mark>);
    from = index + needle.length;
  }
  parts.push(text.slice(from));
  return <>{parts}</>;
}

function blockText(block: LawBlock) {
  return block.kind === "heading" ? block.title : `${block.title} ${block.paras.map((p) => p.t).join(" ")}`;
}

function paraClass(c: string) {
  if (/parrafo_2|sangrado|cita/.test(c)) return "law-p indent";
  if (/centro|firma/.test(c)) return "law-p center";
  return "law-p";
}

function Block({ block, query, focused }: { block: LawBlock; query: string; focused: boolean }) {
  if (block.kind === "heading") return <h3 id={`law-${block.id}`} className={`law-heading lvl-${block.level}`}><Highlight text={block.title} query={query} /></h3>;
  return <article id={`law-${block.id}`} className={`law-block ${block.kind}${focused ? " focused" : ""}`}>
    <h4><Highlight text={block.title} query={query} /></h4>
    {block.paras.map((para, index) => <p key={index} className={paraClass(para.c)}><Highlight text={para.t} query={query} /></p>)}
  </article>;
}

function LawViewer({ initial, onClose }: { initial: Request; onClose: () => void }) {
  const [slug, setSlug] = useState(initial.law);
  const [focus, setFocus] = useState<string[]>(initial.articles ?? []);
  const [text, setText] = useState<LawText | null | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [jump, setJump] = useState("");
  const [indexOpen, setIndexOpen] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const law = lawBySlug(slug);

  useEffect(() => {
    let live = true;
    setText(undefined);
    loadLaw(slug).then((value) => live && setText(value));
    return () => { live = false; };
  }, [slug]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = before; };
  }, [onClose]);

  const q = query.trim().length >= 2 ? query.trim() : "";
  const visible = useMemo(() => {
    if (!text) return [];
    if (q) {
      const needle = norm(q);
      return text.blocks.filter((block) => norm(blockText(block)).includes(needle));
    }
    if (focus.length) return focus.flatMap((num) => text.blocks.filter((block) => block.kind === "article" && block.num === num));
    return text.blocks;
  }, [text, q, focus]);
  const missing = text && !q ? focus.filter((num) => !text.blocks.some((block) => block.kind === "article" && block.num === num)) : [];
  const articles = useMemo(() => text?.blocks.filter((block) => block.kind !== "section" || block.title !== "Text") ?? [], [text]);

  function goTo(id: string) {
    setFocus([]);
    setQuery("");
    setIndexOpen(false);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.getElementById(`law-${id}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
    }));
  }
  function jumpTo(event: React.FormEvent) {
    event.preventDefault();
    const num = norm(jump.trim()).replace(/^(art(iculo|icle)?\.?\s*)/, "");
    const block = text?.blocks.find((item) => item.kind === "article" && item.num === num);
    if (block) { goTo(block.id); setJump(""); }
  }
  function changeLaw(next: string) {
    setSlug(next);
    setFocus([]);
    setQuery("");
    body.current?.scrollTo({ top: 0 });
  }

  return createPortal(<PopupHighlighter><div className="dlg-backdrop law-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <div className="dlg law-viewer" role="dialog" aria-modal="true" aria-label={law?.title ?? "Normativa"}>
      <header className="law-top">
        <div className="law-title">
          <select value={slug} onChange={(event) => changeLaw(event.target.value)} aria-label="Norma">
            {LAW_GROUPS.map((group) => <optgroup key={group} label={group}>
              {LAWS.filter((item) => item.group === group).map((item) => <option key={item.slug} value={item.slug}>{item.short} · {item.title}</option>)}
            </optgroup>)}
          </select>
          <small>{law?.title}{text?.fetchedAt ? ` · text consolidat descarregat el ${new Date(text.fetchedAt).toLocaleDateString("ca-ES")}` : ""}</small>
        </div>
        <button type="button" className="concept-x law-x" aria-label="Tanca" onClick={onClose}>×</button>
      </header>
      <div className="law-tools">
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cerca paraules dins la norma…" aria-label="Cerca dins la norma" />
        <form onSubmit={jumpTo} className="law-jump"><input value={jump} onChange={(event) => setJump(event.target.value)} placeholder="Art. núm." aria-label="Vés a l'article" inputMode="text" /><button type="submit">Vés-hi</button></form>
        <button type="button" className="law-index-toggle" aria-expanded={indexOpen} onClick={() => setIndexOpen((open) => !open)}>Índex</button>
        {law && <a className="law-boe" href={officialUrl(law, focus[0])} target="_blank" rel="noreferrer">{law.source === "boe" ? "BOE" : "EUR-Lex"} ↗</a>}
      </div>
      {(focus.length > 0 || q) && text && <div className="law-status">
        {q ? <span>{visible.length} {visible.length === 1 ? "fragment conté" : "fragments contenen"} «{q}»</span> : <span>Mostrant {focus.length === 1 ? "l'article" : "els articles"} {focus.join(", ")}{missing.length ? ` · no trobat: ${missing.join(", ")}` : ""}</span>}
        <button type="button" className="link" onClick={() => { setFocus([]); setQuery(""); }}>{q ? "Esborra la cerca" : "Veure la norma sencera"}</button>
      </div>}
      <div className="law-main">
        <nav className={`law-index${indexOpen ? " open" : ""}`} aria-label="Índex de la norma">
          {articles.map((block) => <button key={block.id} type="button" className={block.kind === "heading" ? `idx-h lvl-${block.level}` : "idx-a"} onClick={() => goTo(block.id)}>
            {block.kind === "heading" ? block.title : block.title.replace(/^Artículo\s+/i, "Art. ")}
          </button>)}
        </nav>
        <div className="law-body" ref={body}>
          {text === undefined && <p className="muted law-empty">Carregant el text…</p>}
          {text === null && law && <div className="law-empty">
            <p>Aquesta norma encara no s'ha descarregat a la web.</p>
            <p className="muted">S'obté del {law.source === "boe" ? "BOE" : "EUR-Lex"} automàticament en arrencar <code>npm run dev</code> o <code>npm run build</code> (o amb <code>npm run gci:normes</code>). Mentrestant, la tens a la font oficial:</p>
            <p><a href={officialUrl(law, focus[0])} target="_blank" rel="noreferrer">Obre {law.short} a la font oficial ↗</a></p>
          </div>}
          {text && visible.map((block) => <Block key={block.id} block={block} query={q} focused={focus.length > 0 && block.kind === "article" && focus.includes(block.num ?? "")} />)}
          {text && q && !visible.length && <p className="muted law-empty">Cap fragment no conté «{q}».</p>}
        </div>
      </div>
    </div>
  </div></PopupHighlighter>, document.body);
}

/** Botons per obrir directament els articles que resolen una pregunta. */
export function LawRefButtons({ refs }: { refs: LawRef[] }) {
  const open = useOpenLaw();
  if (!refs.length) return null;
  return <div className="law-refs">
    {refs.map((ref) => {
      const law = lawBySlug(ref.law);
      if (!law) return null;
      return <span key={ref.law} className="law-ref-group">
        <span className="law-ref-name">{law.short}</span>
        {ref.articles.map((article) => <button key={article} type="button" className="law-chip" title={`Obre l'article ${article} · ${law.title}`} onClick={() => open({ law: ref.law, articles: [article] })}>art. {article}</button>)}
        {ref.articles.length > 1 && <button type="button" className="law-chip all" onClick={() => open({ law: ref.law, articles: ref.articles })}>tots junts</button>}
      </span>;
    })}
  </div>;
}
