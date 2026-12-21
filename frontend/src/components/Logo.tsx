export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logo">
      <svg viewBox="0 0 28 28" className="logo-mark" aria-hidden="true">
        <rect width="28" height="28" rx="8" fill="var(--brand)" />
        <path d="M9 7.5v13h10" fill="none" stroke="var(--on-brand)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19" cy="10" r="2.4" fill="var(--on-brand)" />
      </svg>
      {!compact && <span className="logo-word">Lumora</span>}
    </span>
  )
}
