import { pc } from '../lib/palette'
import { Wordmark } from './Wordmark'
/**
 * Lumora's mark, kept minimal: a cream L for the desk and a dot for the lamp, on an ember
 * tile. The same drawing as the favicon. Beside it, the outlined LUMORA, the same drawing as
 * the big word at the foot of the shop. Screen readers hear "Lumora".
 */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" className="logo-mark" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#ff5a1f" style={{ fill: pc('ff5a1f') }} />
        <path d="M11 8v15h11" fill="none" stroke="#fff4ea" style={{ stroke: pc('fff4ea') }} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="21.5" cy="11.5" r="3" fill="#fff4ea" style={{ fill: pc('fff4ea') }} />
      </svg>
      {!compact && <Wordmark className="logo-word" label="Lumora" />}
    </span>
  )
}
