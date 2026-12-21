import type { JSX } from 'react'

/** Simple illustrations so the demo needs no image files or external assets. */
const PALETTES: Record<string, [string, string, string]> = {
  amber: ['#fff4e0', '#ffd79a', '#e8973a'],
  sage: ['#eef5ec', '#c8dfc2', '#6f9a66'],
  slate: ['#eef1f6', '#cdd5e3', '#55627a'],
  clay: ['#fbefe9', '#f2c9b6', '#c06d4c'],
  ocean: ['#e9f3fb', '#bcdaf1', '#3f7fb3'],
  moss: ['#eef4e6', '#cfe0b6', '#6b8b3d'],
}

const SHAPES: Record<string, (c: string, d: string) => JSX.Element> = {
  'desk-lamp': (c, d) => (
    <g>
      <rect x="70" y="128" width="60" height="10" rx="5" fill={d} />
      <path d="M100 128 L86 82 L120 58" stroke={d} strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M112 44 L146 62 L128 82 Z" fill={d} />
      <circle cx="132" cy="84" r="16" fill={c} opacity="0.9" />
    </g>
  ),
  'notebook-set': (c, d) => (
    <g>
      <rect x="62" y="48" width="64" height="86" rx="6" fill={c} />
      <rect x="72" y="42" width="64" height="86" rx="6" fill={d} opacity="0.55" />
      <rect x="82" y="36" width="64" height="86" rx="6" fill={d} />
      <path d="M96 56h36M96 68h36M96 80h24" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
    </g>
  ),
  'wireless-charger': (c, d) => (
    <g>
      <ellipse cx="100" cy="108" rx="54" ry="20" fill={d} />
      <ellipse cx="100" cy="100" rx="54" ry="20" fill={c} />
      <path d="M100 58 v20 M88 70 l12 12 12-12" stroke={d} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  'ceramic-mug': (c, d) => (
    <g>
      <path d="M66 58h58v56a18 18 0 0 1-18 18H84a18 18 0 0 1-18-18Z" fill={d} />
      <path d="M124 72h8a14 14 0 0 1 0 28h-8" stroke={d} strokeWidth="8" fill="none" />
      <path d="M66 58h58v10H66z" fill={c} opacity="0.6" />
      <path d="M86 34c-4 6 4 10 0 16M104 34c-4 6 4 10 0 16" stroke={d} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6" />
    </g>
  ),
  'desk-mat': (c, d) => (
    <g>
      <rect x="40" y="70" width="120" height="56" rx="10" fill={d} transform="skewX(-12) translate(14 0)" />
      <rect x="40" y="62" width="120" height="56" rx="10" fill={c} transform="skewX(-12) translate(14 0)" />
      <circle cx="124" cy="88" r="7" fill={d} opacity="0.7" />
    </g>
  ),
  'plant-pot': (c, d) => (
    <g>
      <path d="M100 86c-4-22 6-38 26-44-2 22-10 36-26 44Z" fill={d} />
      <path d="M100 86c2-18-8-32-26-36 0 18 10 30 26 36Z" fill={d} opacity="0.75" />
      <path d="M70 88h60l-8 46H78Z" fill={c} />
      <rect x="66" y="84" width="68" height="10" rx="4" fill={d} opacity="0.5" />
    </g>
  ),
}

export function ProductArt({ productId, accent }: { productId: string; accent: string }) {
  const [bg, light, dark] = PALETTES[accent] ?? PALETTES.slate
  const shape = SHAPES[productId]
  return (
    <svg viewBox="0 0 200 170" role="img" aria-hidden="true" className="product-art">
      <rect width="200" height="170" fill={bg} />
      <circle cx="160" cy="30" r="46" fill={light} opacity="0.45" />
      {shape ? shape(light, dark) : <circle cx="100" cy="85" r="34" fill={dark} />}
    </svg>
  )
}
