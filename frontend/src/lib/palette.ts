import { PALETTE_BASE } from './paletteBase'

/**
 * Colour palettes. Every warm colour in the design is read as var(--pc-<ember hex>, <ember value>),
 * so Ember sets nothing and looks exactly as it always has. Any other palette moves each of those
 * colours to its own hue in OKLCH: lightness is kept (so text and buttons keep their contrast),
 * strong colours get the palette's hue and saturation, and the warm greys get a faint tint of it.
 * Status colours (paid green, failed red, warning amber) and the coins are never in the list.
 */
export type PaletteId = 'ember' | 'cobalt' | 'forest' | 'violet' | 'rose' | 'graphite'

export interface Palette {
  id: PaletteId
  name: string
  /** Hue that Ember's orange (about 38°) moves to. */
  hue: number
  /** How far the lighter warm tones (peach, glow) spread from it, per degree of their Ember hue. */
  spread: number
  /** Saturation of the strong colours, relative to Ember's. */
  chroma: number
  /** Lightness shift for the strong colours (scaled by how strong they are). */
  light: number
  /** Hue and saturation of the warm greys. */
  greyHue: number
  greyChroma: number
}

export const PALETTES: Palette[] = [
  { id: 'ember', name: 'Ember', hue: 38, spread: 1, chroma: 1, light: 0, greyHue: 60, greyChroma: 1 },
  { id: 'cobalt', name: 'Cobalt', hue: 262, spread: 0.35, chroma: 1, light: -0.025, greyHue: 255, greyChroma: 1 },
  // Forest: a deep forest green (brand about #2d900e), darker than the paid mint and leaning
  // yellow of it; dark text on it still reads at 4.5:1.
  { id: 'forest', name: 'Forest', hue: 140, spread: -0.5, chroma: 0.85, light: -0.11, greyHue: 150, greyChroma: 0.9 },
  { id: 'violet', name: 'Violet', hue: 302, spread: 0.35, chroma: 1, light: 0, greyHue: 300, greyChroma: 1 },
  { id: 'rose', name: 'Rose', hue: 354, spread: -0.4, chroma: 0.95, light: 0.01, greyHue: 10, greyChroma: 0.9 },
  { id: 'graphite', name: 'Graphite', hue: 260, spread: 0, chroma: 0, light: -0.03, greyHue: 260, greyChroma: 0 },
]

export const paletteOf = (id: string): Palette => PALETTES.find((p) => p.id === id) ?? PALETTES[0]

type RGB = [number, number, number]

const toLin = (c: number) => {
  c /= 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const fromLin = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

export function hexRgb(hex: string): RGB {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
}

function oklab([r, g, b]: RGB) {
  const [R, G, B] = [toLin(r), toLin(g), toLin(b)]
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
function linFromOklab(L: number, a: number, b: number) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

export function oklch(rgb: RGB) {
  const [L, a, b] = oklab(rgb)
  return { L, C: Math.hypot(a, b), H: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }
}

/** OKLCH to sRGB, lowering saturation until it fits the screen's colours. */
export function fromOklch(L: number, C: number, H: number): RGB {
  const h = (H * Math.PI) / 180
  let lo = 0
  let hi = C
  const at = (c: number) => linFromOklab(L, c * Math.cos(h), c * Math.sin(h))
  const fits = (v: number[]) => v.every((x) => x >= -1e-4 && x <= 1 + 1e-4)
  if (!fits(at(hi))) {
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (fits(at(mid))) lo = mid
      else hi = mid
    }
    hi = lo
  }
  return at(hi).map((x) => Math.round(Math.min(255, Math.max(0, fromLin(Math.min(1, Math.max(0, x))))))) as RGB
}

/** One Ember colour in another palette. */
export function shift(rgb: RGB, p: Palette): RGB {
  if (p.id === 'ember') return rgb
  const { L, C, H } = oklch(rgb)
  if (C < 0.04) return fromOklch(L, C * p.greyChroma, p.greyHue)
  const strength = Math.min(1, C / 0.12)
  const hue = p.hue + (H - 38) * p.spread
  return fromOklch(Math.min(0.99, Math.max(0, L + p.light * strength)), C * p.chroma, (hue + 360) % 360)
}

const cssCache = new Map<PaletteId, string>()
/** The variables that turn the design into a palette; empty for Ember. Worked out once each. */
export function paletteCss(p: Palette): string {
  if (p.id === 'ember') return ''
  const hit = cssCache.get(p.id)
  if (hit !== undefined) return hit
  const vars = PALETTE_BASE.map((hex) => `--pc-${hex}: ${shift(hexRgb(hex), p).join(' ')};`).join('')
  const css = `:root{${vars}}`
  cssCache.set(p.id, css)
  return css
}

/** A palette's colour for an Ember hex, as CSS, for swatches and drawings. */
export const pc = (hex: string) => {
  const [r, g, b] = hexRgb(hex)
  return `rgb(var(--pc-${hex.replace('#', '')}, ${r} ${g} ${b}))`
}

/** WCAG contrast between two sRGB colours. */
export function contrast(a: RGB, b: RGB) {
  const Y = ([r, g, b]: RGB) => 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b)
  const [x, y] = [Y(a), Y(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** Distance in OKLab, for telling a brand colour apart from a status colour. */
export function deltaE(a: RGB, b: RGB) {
  const [p, q] = [oklab(a), oklab(b)]
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}
