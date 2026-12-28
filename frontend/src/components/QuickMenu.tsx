import { useEffect, useRef, useState, type CSSProperties } from "react";
import { NavLink, useLocation } from "react-router";
import type { User } from "../api";
import { getTheme, setTheme, type Theme } from "../theme";

interface Props {
  user: User;
  hasCyrano: boolean;
  hasPoemes?: boolean;
  verse?: string | null;
  onLogout: () => void;
}

// Poemes és una aplicació incrustada; surt al menú d'entrada, just sota Cyrano, i no al Hub.
export const POEMES_URL = "/apps/poemes/";

const ICONS = {
  poemes: "M20 4c-6.500 1-11.500 6-13 13l-1.500 3M7 17c3.500-.3 6.500-2 8.500-5M9.300 12.500c2.200-.3 4-1.300 5.500-3",
  hub: "M4 11l8-7 8 7v9H4z",
  cyrano: "M4 5h6a3 3 0 013 3v12a2 2 0 00-2-2H4zM20 5h-6a3 3 0 00-3 3",
  aws: "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5",
  gci: "M5 4h14v16H5zM9 4v16M12 8h4M12 12h4M12 16h3",
  tfm: "M5 4h14v16H5zM9 4v16M12 8h4M12 12h4M12 16h3",
  angles: "M4 5h16v11h-8l-4 4v-4H4zM9.500 13l2.500-6 2.500 6M10.300 11h3.400",
  aprendre: "M2.5 9.500L12 5l9.500 4.500L12 14zM6.500 11.700v4.300c3 2.600 8 2.600 11 0v-4.300M21.500 9.500v5.500",
  gestio: "M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1",
};

// Aplicacions d'estudi: van totes dins d'«Aprendre». Una de nova només s'ha d'afegir aquí.
const LEARNING: { to: string; label: string; icon: keyof typeof ICONS; parts?: { to: string; label: string }[] }[] = [
  { to: "/aws", label: "AWS", icon: "aws" },
  { to: "/gci", label: "GCI", icon: "gci" },
  { to: "/tfm", label: "TFM", icon: "tfm" },
  { to: "/angles", label: "Anglès", icon: "angles", parts: [{ to: "/phrasal", label: "Phrasal verbs" }, { to: "/angles/preposicions", label: "Preposicions" }] },
];

// Tot el que es veu al submenú, en ordre; les parts d'una app hi surten a sota, sagnades.
const LEARN_LINKS: { to: string; label: string; icon?: keyof typeof ICONS }[] = LEARNING.flatMap(({ parts = [], ...app }) => [app, ...parts]);

const LEARN = "#aprendre"; // no és cap pàgina: només obre el submenú

function Icon({ name }: { name: keyof typeof ICONS }) {
  return <span className="quick-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg></span>;
}

// «Aprendre»: amb el ratolí s'obre en passar-hi per sobre; amb el dit o el teclat, prement-lo (i tornant-hi es plega).
function LearnGroup({ menuOpen, order, onPick }: { menuOpen: boolean; order: number; onPick: () => void }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const closing = useRef<number>();
  const here = LEARN_LINKS.some((l) => pathname === l.to || pathname.startsWith(`${l.to}/`));
  const show = menuOpen && open;
  useEffect(() => {
    if (!menuOpen) setOpen(false);
    return () => window.clearTimeout(closing.current);
  }, [menuOpen]);
  // Esc plega primer el submenú; el següent Esc ja tanca el menú.
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      setOpen(false);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [show]);
  const byMouse = useRef(false); // el clic del ratolí arriba quan ja és obert: no l'ha de plegar
  return (
    <div
      className={`quick-group${show ? " show" : ""}`}
      style={{ ["--i" as string]: order } as CSSProperties}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        window.clearTimeout(closing.current);
        setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        // Un petit marge perquè no es tanqui si el ratolí surt un instant de camí al submenú.
        closing.current = window.setTimeout(() => setOpen(false), 260);
      }}
    >
      <button
        type="button"
        className={`quick-item quick-learn${here ? " active" : ""}`}
        tabIndex={menuOpen ? 0 : -1}
        aria-expanded={show}
        aria-controls="quick-sub"
        onPointerDown={(e) => { byMouse.current = e.pointerType === "mouse"; }}
        onClick={(e) => {
          const mouse = byMouse.current && e.detail > 0;
          setOpen((o) => mouse || !o);
        }}
      >
        <Icon name="aprendre" />
        Aprendre
        <svg className="quick-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.500l6.500 6.500L9 18.500" /></svg>
      </button>
      <div className="quick-sub" id="quick-sub" role="group" aria-label="Aprendre">
        <div className="quick-sub-in">
          {LEARN_LINKS.map((l, k) => (
            <NavLink key={l.to} to={l.to} end={l.to === "/angles"} className={`quick-subitem${l.icon ? "" : " part"}`} tabIndex={show ? 0 : -1} style={{ ["--k" as string]: k } as CSSProperties} onClick={onPick}>
              {l.icon && <Icon name={l.icon} />}
              {l.label}
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
}

// Menú del mòbil: es desplega cap amunt des del botó del logo (a baix a l'esquerra, només a la pàgina d'inici) o cap avall
// des del logo de dalt a l'esquerra de la capçalera (a totes les pàgines). Sempre és fosc, sigui quin sigui el tema de la web.
// Es plega tocant el logo, el fons, la × o triant una opció.
export function QuickMenu({ user, hasCyrano, hasPoemes = false, verse, onLogout }: Props) {
  // En entrar al lloc (adreça d'inici) es mostra directament el menú, no el Hub.
  const [open, setOpen] = useState(() => window.location.pathname === "/");
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const pick = (t: Theme) => {
    setTheme(t);
    setThemeState(t);
  };
  const [from, setFrom] = useState<"top" | "bottom">("bottom"); // des d'on s'ha obert: el logo de dalt o el de baix
  const { pathname } = useLocation();
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username;
  // El logo de baix només és a la pantalla d'entrada: en triar qualsevol opció, o en navegar, desapareix i queda el de dalt.
  const [entered, setEntered] = useState(false);
  // Només es plega si la ruta canvia de debò (l'StrictMode executa els efectes dos cops en desenvolupament).
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    setOpen(false);
    setEntered(true);
  }, [pathname]);
  const showFab = pathname === "/" && !entered;
  // El logo de dalt a la dreta (capçalera, al mòbil) també obre i tanca el menú.
  useEffect(() => {
    const toggle = () => {
      setFrom("top");
      setOpen((o) => !o);
    };
    window.addEventListener("quick-menu-toggle", toggle);
    return () => window.removeEventListener("quick-menu-toggle", toggle);
  }, []);
  // Mesura on acaba el vers per posar el menú just a sota, al cel buit (variable --verse-b)
  const root = useRef<HTMLDivElement>(null);
  const verseEl = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = verseEl.current;
    const box = root.current;
    if (!box) return;
    const measure = () => box.style.setProperty("--verse-b", el ? `${el.getBoundingClientRect().bottom}px` : "5rem");
    measure();
    window.addEventListener("resize", measure);
    const ro = el ? new ResizeObserver(measure) : null;
    if (el) ro?.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [verse]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const items: { to: string; label: string; icon: keyof typeof ICONS; end?: boolean }[] = [
    { to: "/", label: "Hub", icon: "hub", end: true },
    ...(hasCyrano ? [{ to: "/cyrano", label: "Cyrano", icon: "cyrano" as const }] : []),
    ...(hasPoemes ? [{ to: "/app/poemes", label: "Poemes", icon: "poemes" as const }] : []),
    ...(user.role === "admin"
      ? [
          { to: LEARN, label: "Aprendre", icon: "aprendre" as const },
          { to: "/gestio", label: "Gestió", icon: "gestio" as const },
        ]
      : []),
  ];

  const pickItem = () => {
    setEntered(true);
    setOpen(false);
  };

  return (
    <div ref={root} className={`quick${open ? " open" : ""}${showFab ? " home" : ""} from-${from}`}>
      <div className="quick-veil" onClick={() => setOpen(false)} aria-hidden="true">
        <span className="q-stars" />
        <svg className="q-stage" viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="qs-floor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1b120a" />
              <stop offset="0.5" stopColor="#6e4a28" />
              <stop offset="1" stopColor="#b98550" />
            </linearGradient>
            <radialGradient id="qs-lit" cx="0.45" cy="0.55" r="0.6">
              <stop offset="0" stopColor="#f6d6a0" stopOpacity="0.38" />
              <stop offset="1" stopColor="#f6d6a0" stopOpacity="0" />
            </radialGradient>
            <clipPath id="qs-clip"><polygon points="28,0 172,0 212,48 -12,48" /></clipPath>
          </defs>
          <polygon points="28,0 172,0 212,48 -12,48" fill="url(#qs-floor)" />
          <g clipPath="url(#qs-clip)">
            {Array.from({ length: 14 }, (_, k) => {
              const y0 = 48 * Math.pow(k / 14, 1.8);
              const y1 = 48 * Math.pow((k + 1) / 14, 1.8);
              return <rect key={k} x="-20" y={y0} width="240" height={y1 - y0} fill={k % 2 ? "#ffffff" : "#000000"} fillOpacity={k % 2 ? 0.035 : 0.05} />;
            })}
          </g>
          <g clipPath="url(#qs-clip)" stroke="#24150a" strokeOpacity="0.6" strokeWidth="0.3" fill="none">
            {Array.from({ length: 13 }, (_, k) => {
              const y = 48 * Math.pow((k + 1) / 14, 1.8);
              return <line key={k} x1="-20" y1={y} x2="220" y2={y} />;
            })}
          </g>
          <polygon points="28,0 172,0 212,48 -12,48" fill="url(#qs-lit)" />
          <rect x="-12" y="48" width="224" height="2" fill="#d9a766" />
          <rect x="-12" y="49.3" width="224" height="0.7" fill="#8a5a2c" />
        </svg>
        <span className="q-hat" aria-hidden="true"><img src="/hat-plume-bg.svg" alt="" /></span>
        <span className="q-foil" aria-hidden="true"><img src="/foil-bg.svg" alt="" /></span>
        <span className="q-bench" aria-hidden="true"><img src="/bench-bg.svg" alt="" /></span>
        <span className="q-balc" aria-hidden="true"><img src="/balcony-bg.svg" alt="" /></span>
        <svg className="q-moon" viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="qm-wood" x1="0.1" y1="0" x2="0.9" y2="1">
              <stop offset="0" stopColor="#f0cf94" />
              <stop offset="0.55" stopColor="#c98f4e" />
              <stop offset="1" stopColor="#7d4f27" />
            </linearGradient>
            <mask id="qm-mask">
              <rect width="120" height="120" fill="#000" />
              <g transform="rotate(-8 60 60)">
                <circle cx="60" cy="60" r="52" fill="#fff" />
                <circle cx="80" cy="50" r="50" fill="#000" />
              </g>
            </mask>
            <pattern id="qm-planks" width="120" height="9" patternUnits="userSpaceOnUse">
              <rect width="120" height="9" fill="none" />
              <rect y="0" width="120" height="1.1" fill="#3a2008" opacity="0.5" />
              <rect y="1.1" width="120" height="0.8" fill="#fff3d6" opacity="0.18" />
            </pattern>
          </defs>
          <g mask="url(#qm-mask)">
            <rect width="120" height="120" fill="url(#qm-wood)" />
            <rect width="120" height="120" fill="url(#qm-planks)" />
          </g>
        </svg>
        <button type="button" className="q-close" aria-label="Tanca el menú" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>×</button>
        {verse && <span ref={verseEl} className="q-verse">{verse}</span>}
      </div>
      <div className="quick-theme" role="group" aria-label="Tema">
        {(["dark", "light"] as const).map((t) => (
          <button key={t} type="button" tabIndex={open ? 0 : -1} className={`qt-dot ${t}${theme === t ? " on" : ""}`} aria-pressed={theme === t} aria-label={t === "dark" ? "Tema fosc" : "Tema clar"} title={t === "dark" ? "Tema fosc" : "Tema clar"} onClick={() => pick(t)} />
        ))}
      </div>
      <nav className="quick-stack" aria-label="Menú" aria-hidden={!open}>
        {items.map((it, i) => it.to === LEARN ? (
          <LearnGroup key={it.to} menuOpen={open} order={i} onPick={pickItem} />
        ) : (
          <NavLink key={it.to} to={it.to} end={it.end} tabIndex={open ? 0 : -1} className={`quick-item q${i}`} onClick={pickItem} style={{ ["--i" as string]: i }}>
            <Icon name={it.icon} />
            {it.label}
          </NavLink>
        )).reverse()}
      </nav>
      <div className="quick-user" style={{ ["--i" as string]: items.length }}>
        <NavLink to="/perfil" tabIndex={open ? 0 : -1}>{name}</NavLink>
        <button type="button" tabIndex={open ? 0 : -1} onClick={onLogout} className="quick-exit">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 4.2A8 8 0 1019.8 15 6.5 6.5 0 0115.5 4.2z" /></svg>
          <span>Sortir</span>
        </button>
      </div>
    </div>
  );
}
