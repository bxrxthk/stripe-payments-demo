import { useId } from 'react'

/**
 * Lumora's mark: an L for the desk, a lamp's glow above it, and its light falling on the
 * desk's edge, on a dark tile. The word is set in the brand's wide, heavy face.
 */
export function Logo({ compact = false }: { compact?: boolean }) {
  const p = useId().replace(/:/g, '')
  const u = (n: string) => `url(#${p}-${n})`
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" className="logo-mark" aria-hidden="true">
        <defs>
          <linearGradient id={`${p}-t`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2e1d13" />
            <stop offset="1" stopColor="#110a06" />
          </linearGradient>
          <radialGradient id={`${p}-o`} cx="0.4" cy="0.38" r="0.65">
            <stop offset="0" stopColor="#fff6e8" />
            <stop offset="0.35" stopColor="#ffc27a" />
            <stop offset="0.75" stopColor="#ff7a3d" />
            <stop offset="1" stopColor="#ff5a1f" />
          </radialGradient>
          <radialGradient id={`${p}-h`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ff7a3d" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${p}-c`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc27a" stopOpacity="0.6" />
            <stop offset="1" stopColor="#ff5a1f" stopOpacity="0.05" />
          </linearGradient>
          <radialGradient id={`${p}-s`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffd9a8" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ff7a3d" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill={u('t')} />
        <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" stroke="#ff7a3d" strokeOpacity="0.35" />
        <path className="logo-beam" d="M18.4 14 L23.6 14 L26.4 22.6 L15.2 22.6 Z" fill={u('c')} />
        <ellipse cx="20.8" cy="22.6" rx="5.6" ry="1.6" fill={u('s')} />
        <circle cx="21" cy="11" r="8" fill={u('h')} />
        <path
          d="M10.2 7.4 V22.6 H23.6"
          fill="none"
          stroke="#fff4ea"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="21" cy="11" r="4" fill={u('o')} />
      </svg>
      {!compact && <span className="logo-word">Lumora</span>}
    </span>
  )
}
