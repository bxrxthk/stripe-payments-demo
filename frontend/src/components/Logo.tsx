/** Lumora's mark: the glow of the Halo lamp, in the brand's filament orange. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logo">
      <svg viewBox="0 0 28 28" className="logo-mark" aria-hidden="true">
        <defs>
          <radialGradient id="lumora-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff3e0" />
            <stop offset="0.45" stopColor="#ffb070" />
            <stop offset="1" stopColor="#ff5a1f" />
          </radialGradient>
        </defs>
        <circle cx="14" cy="14" r="14" fill="#ff5a1f" opacity="0.18" />
        <circle cx="14" cy="14" r="8.5" fill="url(#lumora-glow)" />
      </svg>
      {!compact && <span className="logo-word">Lumora</span>}
    </span>
  )
}
