/**
 * A minted-looking coin drawn in SVG: metal gradient, reeded edge, raised rim and an
 * embossed currency sign. Generic on purpose: it copies no real coin's design.
 * Stand-in until licensed coin photos are dropped in.
 */
type Metal = { ring: [string, string, string]; core: [string, string, string]; ink: string }

const METALS: Record<'brass' | 'euro' | 'rupee', Metal> = {
  brass: { ring: ['#fff0b8', '#d9a33a', '#8a5a12'], core: ['#fff0b8', '#d9a33a', '#8a5a12'], ink: '#6b420a' },
  euro: { ring: ['#ffffff', '#c9ccd2', '#6f737c'], core: ['#fff0b8', '#d9a33a', '#8a5a12'], ink: '#6b420a' },
  rupee: { ring: ['#fff0b8', '#d9a33a', '#8a5a12'], core: ['#ffffff', '#c9ccd2', '#6f737c'], ink: '#4d5159' },
}

export function Coin({ metal, sign, id }: { metal: keyof typeof METALS; sign: string; id: string }) {
  const m = METALS[metal]
  const teeth = Array.from({ length: 120 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2
    return `M${(100 + 94 * Math.cos(a)).toFixed(2)},${(100 + 94 * Math.sin(a)).toFixed(2)} L${(100 + 99 * Math.cos(a)).toFixed(2)},${(100 + 99 * Math.sin(a)).toFixed(2)}`
  }).join(' ')
  return (
    <svg className="coin" viewBox="0 0 200 200" overflow="visible" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-ring`} cx="0.32" cy="0.28" r="0.85">
          <stop offset="0" stopColor={m.ring[0]} />
          <stop offset="0.45" stopColor={m.ring[1]} />
          <stop offset="1" stopColor={m.ring[2]} />
        </radialGradient>
        <radialGradient id={`${id}-core`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor={m.core[0]} />
          <stop offset="0.5" stopColor={m.core[1]} />
          <stop offset="1" stopColor={m.core[2]} />
        </radialGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="104" r="99" fill="#000" opacity="0.35" />
      <circle cx="100" cy="100" r="99" fill={m.ring[2]} />
      <path d={teeth} stroke={m.ring[2]} strokeWidth="2.2" opacity="0.9" />
      <circle cx="100" cy="100" r="93" fill={`url(#${id}-ring)`} />
      <circle cx="100" cy="100" r="80" fill="none" stroke={m.ring[2]} strokeOpacity="0.5" strokeWidth="2" />
      <circle cx="100" cy="100" r={metal === 'brass' ? 78 : 62} fill={`url(#${id}-core)`} />
      <circle cx="100" cy="100" r={metal === 'brass' ? 78 : 62} fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2
        return <circle key={i} cx={100 + 86 * Math.cos(a)} cy={100 + 86 * Math.sin(a)} r="2.6" fill={m.ring[2]} opacity="0.55" />
      })}
      <text x="101.5" y="128" textAnchor="middle" className="coin-sign" fill="#fff" opacity="0.5">
        {sign}
      </text>
      <text x="100" y="126" textAnchor="middle" className="coin-sign" fill={m.ink}>
        {sign}
      </text>
      <circle cx="100" cy="100" r="93" fill={`url(#${id}-shine)`} />
    </svg>
  )
}
