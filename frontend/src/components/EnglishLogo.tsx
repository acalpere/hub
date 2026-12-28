export function EnglishLogo({ name }: { name: string }) {
  return <span className="gci-logo" aria-label={`Anglès: ${name}`}><span>EN</span><small>{name}</small></span>;
}
