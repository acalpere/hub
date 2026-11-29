export function TfmLogo({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`tfm-logo ${compact ? "compact" : ""} ${className}`.trim()} aria-label="TFM">
      <span>TFM</span>
      {!compact && <small>Arseligendi</small>}
    </span>
  );
}
