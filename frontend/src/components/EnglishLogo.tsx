export function EnglishLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`gci-logo ${compact ? "compact" : ""}`.trim()} aria-label="Anglès">
      <span>EN</span>
      {!compact && <small>Anglès</small>}
    </span>
  );
}
