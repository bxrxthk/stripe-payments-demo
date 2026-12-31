import { pc } from '../../lib/palette'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

/** Money set big, with the cents small and raised: "$4,812" + ".40". */
export function splitMoney(text: string): ReactNode {
  const at = text.lastIndexOf('.')
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <small className="cents">{text.slice(at)}</small>
    </>
  )
}

// A scalloped badge outline (12 soft lobes), as a CSS polygon so the button keeps its shape.
export const SCALLOP = (() => {
  const pts: string[] = []
  const n = 96
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    const r = 46 + 4 * Math.cos(12 * t)
    pts.push(`${(50 + r * Math.cos(t)).toFixed(2)}% ${(50 + r * Math.sin(t)).toFixed(2)}%`)
  }
  return `polygon(${pts.join(',')})`
})()

export function BadgeLink({ to, label, tone, children }: { to: string; label: string; tone: 'ember' | 'glow' | 'cream' | 'ink'; children: ReactNode }) {
  return (
    <Link to={to} className="badge-link">
      <span className={`badge-shape tone-${tone}`} style={{ clipPath: SCALLOP }} aria-hidden="true">
        {children}
      </span>
      <span className="badge-label">{label}</span>
    </Link>
  )
}

/** The wallet's dark sleeve, in the card stack's own 260 x 220 units. */
export const SLEEVE = 'M30 108 Q30 96 42 96 L218 96 Q230 96 230 108 L226 186 Q225 198 212 198 L48 198 Q35 198 34 186 Z'
export const STACK_W = 260

/** The sleeve outline moved and scaled into another element's box, for clip-path: path(). */
export function sleeveIn(scale: number, dx: number, dy: number) {
  let i = 0
  return SLEEVE.replace(/-?\d+(\.\d+)?/g, (n) => {
    const v = Number(n) * scale + (i++ % 2 === 0 ? dx : dy)
    return v.toFixed(1)
  })
}

/** The three cards' outlines, in the same units, for the hero amount's smart inversion. */
export const STACK_CARDS = [
  'x="48" y="30" width="150" height="96" rx="14" transform="rotate(-14 123 78)"',
  'x="62" y="22" width="150" height="96" rx="14" transform="rotate(-4 137 70)"',
  'x="74" y="30" width="150" height="96" rx="14" transform="rotate(8 149 78)"',
]

/** Three payment cards fanned out of a dark sleeve, drawn in SVG with light and shadow. */
export function CardStack() {
  return (
    <svg className="card-stack" viewBox="0 0 260 220" aria-hidden="true">
      <defs>
        <linearGradient id="cs-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff9a5c" style={{ stopColor: pc('ff9a5c') }} />
          <stop offset="1" stopColor="#e0430c" style={{ stopColor: pc('e0430c') }} />
        </linearGradient>
        <linearGradient id="cs-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4ea" style={{ stopColor: pc('fff4ea') }} />
          <stop offset="1" stopColor="#e9d8c6" style={{ stopColor: pc('e9d8c6') }} />
        </linearGradient>
        <linearGradient id="cs-c" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffc48a" style={{ stopColor: pc('ffc48a') }} />
          <stop offset="1" stopColor="#ff8a3d" style={{ stopColor: pc('ff8a3d') }} />
        </linearGradient>
        <linearGradient id="cs-sleeve" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a2b20" style={{ stopColor: pc('3a2b20') }} />
          <stop offset="1" stopColor="#140e0a" style={{ stopColor: pc('140e0a') }} />
        </linearGradient>
        <filter id="cs-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      <ellipse cx="130" cy="204" rx="96" ry="10" fill="#000" opacity="0.45" filter="url(#cs-soft)" />
      <g className="cs-card cs-1">
        <rect x="48" y="30" width="150" height="96" rx="14" transform="rotate(-14 123 78)" fill="url(#cs-c)" />
      </g>
      <g className="cs-card cs-2">
        <rect x="62" y="22" width="150" height="96" rx="14" transform="rotate(-4 137 70)" fill="url(#cs-b)" />
        <rect x="80" y="44" width="26" height="19" rx="4" transform="rotate(-4 137 70)" fill="#d9a46b" style={{ fill: pc('d9a46b') }} />
      </g>
      <g className="cs-card cs-3">
        <rect x="74" y="30" width="150" height="96" rx="14" transform="rotate(8 149 78)" fill="url(#cs-a)" />
        <rect x="92" y="52" width="26" height="19" rx="4" transform="rotate(8 149 78)" fill="#ffe0b8" style={{ fill: pc('ffe0b8') }} />
        <circle cx="200" cy="104" r="9" transform="rotate(8 149 78)" fill="#fff4ea" style={{ fill: pc('fff4ea') }} opacity="0.85" />
      </g>
      <path className="cs-sleeve" d={SLEEVE} fill="url(#cs-sleeve)" />
      <path d="M30 108 Q130 132 230 108" fill="none" stroke="#4d3a2c" style={{ stroke: pc('4d3a2c') }} strokeWidth="2" />
      <path d="M44 186 L216 186" stroke="#2b1f17" style={{ stroke: pc('2b1f17') }} strokeWidth="2" strokeDasharray="5 5" />
    </svg>
  )
}
