export function PhrasalLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`gci-logo ${compact ? "compact" : ""}`.trim()} aria-label="Phrasal verbs">
      <span>PV</span>
      {!compact && <small>Phrasal verbs</small>}
    </span>
  );
}
