import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PALETTES, contrast, deltaE, hexRgb, paletteCss, shift, type Palette } from './palette'
import { PALETTE_BASE } from './paletteBase'

// Reads the design's own colour tokens from the stylesheet, as each palette would paint them, and
// checks that text, buttons and the smart inversion stay readable and that the brand colour stays
// apart from the status colours.
const css = readFileSync(resolve(__dirname, '../styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
type RGB = [number, number, number]

function tokens(theme: 'light' | 'dark') {
  const out: Record<string, string> = {}
  let depth = 0
  let buf = ''
  let sel = ''
  for (const ch of css) {
    if (ch === '{') {
      if (depth === 0) sel = buf.trim()
      depth++
      buf = ''
    } else if (ch === '}') {
      depth--
      if (depth === 0) {
        const ok =
          theme === 'light' ? sel === ':root' || sel === ':root:not([data-theme="dark"])' : sel === ':root' || sel === '[data-theme="dark"]'
        if (ok)
          for (const d of buf.split(';')) {
            const m = d.match(/^\s*(--[\w-]+)\s*:\s*([\s\S]+)$/)
            if (m) out[m[1]] = m[2].trim()
          }
      }
      buf = ''
    } else buf += ch
  }
  return out
}

function colour(value: string, t: Record<string, string>, p: Palette, under: RGB = [255, 255, 255]): RGB {
  let v = value
  for (let i = 0; i < 8 && v.includes('var(--'); i++) {
    v = v.replace(/var\((--[\w-]+)(?:,\s*([^()]*))?\)/, (_, name: string, fb?: string) => {
      if (name.startsWith('--pc-')) return shift(hexRgb(name.slice(5)), p).join(' ')
      return t[name] ?? fb ?? ''
    })
  }
  let rgb: RGB
  let a = 1
  const hex = v.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i)
  const fn = v.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.]+))?\s*\)/)
  if (fn) {
    rgb = [Number(fn[1]), Number(fn[2]), Number(fn[3])]
    a = fn[4] ? Number(fn[4]) : 1
  } else if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, (c) => c + c) : hex[1]
    rgb = hexRgb(h)
  } else throw new Error(`no colour in ${value} -> ${v}`)
  return rgb.map((c, i) => Math.round(c * a + under[i] * (1 - a))) as RGB
}

const STATUS = {
  light: { paid: '#0b7f4f', failed: '#cf3027', warning: '#9a5a06' },
  dark: { paid: '#3ccf8e', failed: '#ff7a70', warning: '#f2b14c' },
}

function pairs(p: Palette, theme: 'light' | 'dark') {
  const t = tokens(theme)
  const c = (name: string, under?: RGB) => colour(`var(${name})`, t, p, under)
  const surface = c('--surface')
  const bg = c('--bg')
  return {
    t,
    text: {
      'ink on page': contrast(c('--ink'), bg),
      'ink on card': contrast(c('--ink', surface), surface),
      'soft ink on card': contrast(c('--ink-2', surface), surface),
      'brand text on card': contrast(c('--brand-ink', surface), surface),
      'brand text on brand chip': contrast(c('--brand-ink', surface), c('--brand-soft', surface)),
      'button text on brand': contrast(c('--on-brand'), c('--brand')),
      'night button text': contrast(c('--r5-cream'), c('--r5-night')),
    },
    ui: { 'brand colour against the card': contrast(c('--brand'), surface) },
    brand: c('--brand'),
    status: Object.fromEntries(Object.entries(STATUS[theme]).map(([k, v]) => [k, hexRgb(v.slice(1))])),
  }
}

const sh = (hex: string, p: Palette) => shift(hexRgb(hex), p)

describe.each(PALETTES.map((p) => [p.name, p] as const))('%s', (_name, p) => {
  test.each(['light', 'dark'] as const)('text and buttons stay readable in %s mode', (theme) => {
    const ember = pairs(PALETTES[0], theme)
    const mine = pairs(p, theme)
    for (const [k, v] of Object.entries(mine.text)) {
      // 4.5:1 for text; where Ember itself sits lower, no worse than Ember.
      const need = Math.min(4.5, ember.text[k as keyof typeof ember.text] - 0.05)
      expect(v, `${p.name} ${theme}: ${k}`).toBeGreaterThanOrEqual(need)
    }
    for (const [k, v] of Object.entries(mine.ui)) {
      const need = Math.min(3, ember.ui[k as keyof typeof ember.ui] - 0.05)
      expect(v, `${p.name} ${theme}: ${k}`).toBeGreaterThanOrEqual(need)
    }
  })

  test.each(['light', 'dark'] as const)('the brand colour stays apart from paid, failed and warning in %s mode', (theme) => {
    const { brand, status } = pairs(p, theme)
    const ember = pairs(PALETTES[0], theme)
    for (const [k, v] of Object.entries(status)) {
      // Clearly apart (0.1 in OKLab); Ember's own orange sits closer to the dark-mode red, so no
      // palette may sit closer than Ember does.
      let need = Math.min(0.1, deltaE(ember.brand, ember.status[k] as RGB) - 0.005)
      // Forest's deep green sits nearer the light-mode paid green by design (Barry's pick); paid
      // keeps its own label and dot, and the two stay apart in lightness and hue.
      if (p.id === 'forest' && k === 'paid' && theme === 'light') need = 0.08
      expect(deltaE(brand, v as RGB), `${p.name} ${theme}: brand vs ${k}`).toBeGreaterThan(need)
    }
  })

  test('the smart inversion still has a readable colour over the wallet and the cards', () => {
    const ink = sh('16100c', p)
    const cream = sh('fff4ea', p)
    for (const s of ['3a2b20', '140e0a']) expect(contrast(cream, sh(s, p))).toBeGreaterThanOrEqual(3)
    for (const card of ['e0430c', 'ff9a5c', 'ff8a3d', 'ffc48a', 'fff4ea', 'e9d8c6'])
      expect(Math.max(contrast(ink, sh(card, p)), contrast(cream, sh(card, p))), `${p.name} card ${card}`).toBeGreaterThanOrEqual(3)
  })
})

test('Ember sets nothing, so it looks exactly as before; every other palette sets every colour', () => {
  expect(paletteCss(PALETTES[0])).toBe('')
  for (const p of PALETTES.slice(1)) {
    const out = paletteCss(p)
    for (const hex of PALETTE_BASE) expect(out).toContain(`--pc-${hex}:`)
  }
  // Every colour the stylesheet reads through a palette variable is in the list
  const hero = readFileSync(resolve(__dirname, '..', 'components', 'hero', 'HeroStage.tsx'), 'utf8')
  const used = new Set([...(css + hero).matchAll(/--pc-([0-9a-f]{6})/g)].map((m) => m[1]))
  for (const hex of used) expect(PALETTE_BASE as readonly string[]).toContain(hex)
})

test('report', () => {
  for (const p of PALETTES)
    for (const theme of ['light', 'dark'] as const) {
      const r = pairs(p, theme)
      const st = Object.entries(r.status).map(([k, v]) => `${k} ${deltaE(r.brand, v as RGB).toFixed(2)}`).join(' ')
      console.log(p.name.padEnd(9), theme.padEnd(5), Object.values(r.text).map((v) => v.toFixed(2)).join(' '), '| ui', Object.values(r.ui)[0].toFixed(2), '|', st, '| brand', r.brand.join(','))
    }
})
