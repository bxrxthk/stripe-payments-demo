import type { JSX } from 'react'

/**
 * Studio-style product renders drawn in SVG, so the demo ships with no image files
 * and no third-party photos. Each product has its own backdrop, light and shadow.
 */
type Palette = { bg1: string; bg2: string; main: string; dark: string; light: string }

const PALETTES: Record<string, Palette> = {
  amber: { bg1: '#fbf1e1', bg2: '#f3dcbb', main: '#2a2d35', dark: '#15171c', light: '#ffd58a' },
  sage: { bg1: '#eef3ea', bg2: '#d6e3cf', main: '#6f9a66', dark: '#46683f', light: '#f6f2e6' },
  slate: { bg1: '#eceff4', bg2: '#d3d9e4', main: '#e9e6df', dark: '#b9b4a9', light: '#ffffff' },
  clay: { bg1: '#f8ece5', bg2: '#ecd0c1', main: '#c46d4b', dark: '#8f4a2f', light: '#f3e7da' },
  ocean: { bg1: '#e6eef6', bg2: '#c7d8ea', main: '#2f4b6e', dark: '#1d324d', light: '#90aacb' },
  moss: { bg1: '#eef2e4', bg2: '#d9e2c4', main: '#d7c3a5', dark: '#a98f6b', light: '#5f8b3b' },
}

function Shadow({ cx, w }: { cx: number; w: number }) {
  return <ellipse cx={cx} cy="236" rx={w} ry="9" fill="#000" opacity="0.14" filter="url(#soft)" />
}

const OBJECTS: Record<string, (p: Palette, id: string) => JSX.Element> = {
  'desk-lamp': (p, id) => (
    <g>
      <Shadow cx={150} w={58} />
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={p.light} stopOpacity="0.9" />
        <stop offset="1" stopColor={p.light} stopOpacity="0" />
      </radialGradient>
      <circle cx="205" cy="138" r="70" fill={`url(#${id}-glow)`} />
      <ellipse cx="150" cy="228" rx="46" ry="10" fill={p.dark} />
      <rect x="104" y="218" width="92" height="10" rx="5" fill={p.main} />
      <path d="M150 218 L128 140 L182 98" stroke={p.main} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="128" cy="140" r="7" fill={p.dark} />
      <path d="M170 76 L222 104 L196 136 Z" fill={`url(#${id}-head)`} />
      <linearGradient id={`${id}-head`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3b3f4a" />
        <stop offset="1" stopColor={p.dark} />
      </linearGradient>
      <ellipse cx="209" cy="120" rx="16" ry="6" transform="rotate(-50 209 120)" fill={p.light} />
    </g>
  ),
  'notebook-set': (p, id) => (
    <g>
      <Shadow cx={150} w={72} />
      <linearGradient id={`${id}-cover`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={p.main} />
        <stop offset="1" stopColor={p.dark} />
      </linearGradient>
      <g transform="rotate(-8 150 160)">
        <rect x="92" y="92" width="108" height="140" rx="8" fill={p.light} stroke="#d9d3c3" />
      </g>
      <g transform="rotate(-3 150 160)">
        <rect x="96" y="88" width="108" height="140" rx="8" fill="#d8b98f" />
      </g>
      <rect x="100" y="84" width="108" height="140" rx="8" fill={`url(#${id}-cover)`} />
      <rect x="100" y="84" width="12" height="140" rx="4" fill="#000" opacity="0.12" />
      <rect x="182" y="84" width="7" height="140" fill={p.dark} opacity="0.7" />
      <rect x="124" y="112" width="44" height="18" rx="3" fill={p.light} opacity="0.9" />
      <g fill={p.light} opacity="0.25">
        {Array.from({ length: 5 }, (_, r) =>
          Array.from({ length: 5 }, (_, c) => <circle key={`${r}-${c}`} cx={128 + c * 10} cy={150 + r * 12} r="1.4" />),
        )}
      </g>
    </g>
  ),
  'wireless-charger': (p, id) => (
    <g>
      <Shadow cx={150} w={78} />
      <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.light} />
        <stop offset="1" stopColor={p.main} />
      </linearGradient>
      <ellipse cx="150" cy="214" rx="78" ry="24" fill={p.dark} />
      <ellipse cx="150" cy="204" rx="78" ry="24" fill={`url(#${id}-top)`} />
      <ellipse cx="150" cy="204" rx="40" ry="12" fill="none" stroke="#5cc8a5" strokeWidth="2" opacity="0.8" />
      <g transform="rotate(-6 150 140)">
        <rect x="114" y="74" width="72" height="132" rx="16" fill="#1c1f26" />
        <rect x="119" y="79" width="62" height="122" rx="12" fill={`url(#${id}-screen)`} />
        <linearGradient id={`${id}-screen`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b7cff" />
          <stop offset="1" stopColor="#9c6bff" />
        </linearGradient>
        <rect x="140" y="84" width="20" height="5" rx="2.5" fill="#1c1f26" />
        <path d="M140 130 h20 M150 120 v20" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      </g>
    </g>
  ),
  'ceramic-mug': (p, id) => (
    <g>
      <Shadow cx={145} w={60} />
      <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={p.dark} />
        <stop offset="0.45" stopColor={p.main} />
        <stop offset="1" stopColor={p.dark} />
      </linearGradient>
      <linearGradient id={`${id}-glaze`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d9ccbb" />
        <stop offset="0.5" stopColor={p.light} />
        <stop offset="1" stopColor="#d9ccbb" />
      </linearGradient>
      <path d="M190 132 h12 a26 26 0 0 1 0 52 h-12" fill="none" stroke={p.dark} strokeWidth="12" />
      <path d="M98 112 h96 v94 a26 26 0 0 1 -26 26 h-44 a26 26 0 0 1 -26 -26 Z" fill={`url(#${id}-body)`} />
      <path d="M98 112 h96 v34 c-16 8 -32 -6 -48 2 s-32 6 -48 -4 Z" fill={`url(#${id}-glaze)`} />
      <ellipse cx="146" cy="112" rx="48" ry="9" fill="#5b3a2b" />
      <ellipse cx="146" cy="111" rx="44" ry="7" fill="#3b2519" />
      <g stroke={p.dark} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.35">
        <path d="M130 92 c-8 -10 8 -16 0 -28" />
        <path d="M152 96 c-8 -10 8 -16 0 -28" />
      </g>
    </g>
  ),
  'desk-mat': (p, id) => (
    <g>
      <linearGradient id={`${id}-felt`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={p.main} />
        <stop offset="1" stopColor={p.dark} />
      </linearGradient>
      <path d="M40 186 L206 132 L270 168 L104 226 Z" fill="#000" opacity="0.12" filter="url(#soft)" />
      <path d="M36 176 L202 122 L266 158 L100 214 Z" fill={`url(#${id}-felt)`} />
      <path d="M36 176 L100 214 L100 220 L36 182 Z" fill={p.dark} />
      <path d="M100 214 L266 158 L266 164 L100 220 Z" fill="#162539" />
      <path d="M92 170 L170 144 L196 158 L118 186 Z" fill={p.light} opacity="0.55" />
      <g stroke={p.main} strokeWidth="1.5" opacity="0.5">
        <path d="M108 174 L178 151 M114 178 L184 155 M120 182 L190 159" />
      </g>
      <ellipse cx="222" cy="152" rx="13" ry="8" fill={p.light} opacity="0.7" />
    </g>
  ),
  'plant-pot': (p, id) => (
    <g>
      <Shadow cx={150} w={52} />
      <linearGradient id={`${id}-pot`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={p.dark} />
        <stop offset="0.5" stopColor={p.main} />
        <stop offset="1" stopColor={p.dark} />
      </linearGradient>
      <g fill={p.light}>
        <path d="M150 140 C120 120 104 86 112 56 C138 72 152 104 150 140 Z" />
        <path d="M150 140 C176 116 200 104 222 108 C210 134 184 146 150 140 Z" opacity="0.85" />
        <path d="M150 140 C132 130 98 126 80 138 C104 156 132 154 150 140 Z" opacity="0.75" />
        <path d="M150 140 C162 112 168 82 186 60 C196 92 180 122 150 140 Z" opacity="0.9" />
      </g>
      <path d="M150 140 v-50" stroke="#3f6127" strokeWidth="2" opacity="0.5" />
      <path d="M104 142 h92 l-10 86 a8 8 0 0 1 -8 7 h-56 a8 8 0 0 1 -8 -7 Z" fill={`url(#${id}-pot)`} />
      <rect x="100" y="136" width="100" height="14" rx="5" fill={p.main} />
      <rect x="100" y="136" width="100" height="4" rx="2" fill="#fff" opacity="0.3" />
    </g>
  ),
}

export function ProductArt({
  productId,
  accent,
  bare = false,
}: {
  productId: string
  accent: string
  /** Draw only the object, with no backdrop, to place it over other artwork. */
  bare?: boolean
}) {
  const p = PALETTES[accent] ?? PALETTES.slate
  const id = `art-${productId}${bare ? '-bare' : ''}`
  const object = OBJECTS[productId]
  return (
    <svg viewBox="0 0 300 260" className="product-art" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-bg`} cx="0.35" cy="0.25" r="0.9">
          <stop offset="0" stopColor={p.bg1} />
          <stop offset="1" stopColor={p.bg2} />
        </radialGradient>
        <filter id="soft" x="-30%" y="-100%" width="160%" height="300%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      {!bare && <rect width="300" height="260" fill={`url(#${id}-bg)`} />}
      {!bare && <rect y="200" width="300" height="60" fill="#fff" opacity="0.18" />}
      {object ? object(p, id) : null}
    </svg>
  )
}
