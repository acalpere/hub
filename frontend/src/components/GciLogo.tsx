export function GciLogo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`gci-logo ${compact ? "compact" : ""} ${className}`.trim()} aria-label="GCI">
      <span>GCI</span>
      {!compact && <small>GSI A2 · 2026</small>}
    </span>
  );
}
