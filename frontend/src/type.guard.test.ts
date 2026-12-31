import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

// One font (Geist), one type scale. Guards against old families, width axes and stray sizes or
// weights creeping back in. See DESIGN.md, Type.
const css = readFileSync(join(__dirname, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const fonts = readFileSync(join(__dirname, 'fonts.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const pkg = readFileSync(join(__dirname, '..', 'package.json'), 'utf8')

const SCALE = ['small', 'label', 'body', 'input', 'section', 'page', 'display', 'wordmark', 'money-s', 'money-m', 'money-l', 'money-xl']
const WEIGHTS = new Set(['400', '500', '600', '700'])
// Pictures, not type: the $ on the coin is lettering inside its SVG, and the hero scene is a drawing
// sized in em from one base size (everything inside it is em, so it scales as one), on the
// home page and on Page not found.
const ART = /\.coin-sign|^\.hs-scene$|^\.nf-scene$/

/** Every declaration with the selector of the rule it sits in. */
function decls(text: string) {
  const out: { sel: string; prop: string; value: string }[] = []
  const stack: string[] = []
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '{') {
      stack.push(text.slice(start, i).trim())
      start = i + 1
    } else if (c === '}') {
      const body = text.slice(start, i)
      const sel = stack.pop() ?? ''
      if (!body.includes('{'))
        for (const d of body.split(';')) {
          const m = d.match(/^\s*([\w-]+)\s*:\s*([\s\S]+?)\s*$/)
          if (m) out.push({ sel, prop: m[1], value: m[2] })
        }
      start = i + 1
    }
  }
  return out
}
const all = decls(css)

test('the only font is Geist, with a size-matched fallback', () => {
  const faces = [...fonts.matchAll(/font-family:\s*"([^"]+)"/g)].map((m) => m[1])
  expect(new Set(faces)).toEqual(new Set(['Geist', 'Geist Fallback']))
  expect(fonts).toMatch(/size-adjust/)
  expect(css).toMatch(/--font:\s*"Geist", "Geist Fallback"/)
  const families = all.filter((d) => d.prop === 'font-family').map((d) => d.value)
  expect(families.filter((v) => v !== 'var(--font)' && v !== 'inherit')).toEqual([])
  const shorthand = all.filter((d) => d.prop === 'font' && d.value !== 'inherit')
  expect(shorthand.filter((d) => !d.value.endsWith('var(--font)'))).toEqual([])
  expect(css).not.toMatch(/Archivo|Inter Variable|monospace|--mono|--r5-disp/)
  expect(pkg).not.toMatch(/@fontsource/)
})

test('the rupee sign comes from Geist, not a fallback', () => {
  // U+20B9 sits in the latin-ext range of the second file
  const ext = fonts.split('@font-face').find((b) => b.includes('geist-latin-ext'))!
  expect(ext).toMatch(/U\+20AD-20C4/)
})

test('no width axis anywhere', () => {
  expect(css).not.toMatch(/font-stretch|wdth/)
})

test('weights are 400, 500, 600 or 700 only', () => {
  const bad = all.flatMap((d) => {
    if (d.prop === 'font-weight') return WEIGHTS.has(d.value) || d.value === 'inherit' ? [] : [`${d.sel}: ${d.value}`]
    if (d.prop === 'font') {
      const w = d.value.match(/^(\d{3})\s/)?.[1]
      return !w || WEIGHTS.has(w) ? [] : [`${d.sel}: ${d.value}`]
    }
    return []
  })
  expect(bad).toEqual([])
})

test('every size is on the scale (fit-to-box sizes are capped by a step of it)', () => {
  const defined = SCALE.filter((t) => new RegExp(`--t-${t}:`).test(css))
  expect(defined).toEqual(SCALE)
  const bad = all.flatMap((d) => {
    if (ART.test(d.sel)) return []
    let size = ''
    if (d.prop === 'font-size') size = d.value
    else if (d.prop === 'font' && d.value !== 'inherit') size = d.value.replace(/^\d{3}\s+/, '').split(/\s*\/|\s+var\(--font\)/)[0]
    else return []
    const relative = /^(inherit|[\d.]+em|[\d.]+%)$/.test(size) || /^min\(1em,/.test(size) || /^max\(var\(--t-input\), 1em\)$/.test(size)
    const tokens = [...size.matchAll(/var\(--t-([\w-]+)\)/g)].map((m) => m[1])
    const onScale = tokens.length > 0 && tokens.every((t) => SCALE.includes(t))
    return relative || onScale ? [] : [`${d.sel}: ${size}`]
  })
  expect(bad).toEqual([])
})

test('money and counts use even-width figures', () => {
  expect(css).toMatch(/body\s*\{\s*font-variant-numeric:\s*tabular-nums/)
  const moneyRules = all.filter((d) => /var\(--t-money/.test(d.value)).map((d) => d.sel)
  expect(moneyRules.length).toBeGreaterThan(20)
})

test('buttons and fields take the page font, and fields stay 16px on phones', () => {
  expect(css).toMatch(/button,\s*input,\s*select,\s*textarea\s*\{[^}]*font:\s*inherit/)
  expect(css).toMatch(/@media \(pointer: coarse\)[\s\S]*?font-size:\s*max\(var\(--t-input\), 1em\)/)
})

test('no component sets its own font family or weight', () => {
  const files: string[] = []
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f)
      if (statSync(p).isDirectory()) walk(p)
      else if (/\.tsx?$/.test(f) && !/\.test\./.test(f)) files.push(p)
    }
  }
  walk(__dirname)
  const bad = files.flatMap((f) => {
    const src = readFileSync(f, 'utf8')
    const hits = src.match(/fontWeight\s*:|fontStretch|font-family=|fontFamily:\s*'(?!Geist)|Archivo|Inter Variable|monospace|≈/g)
    return hits ? [`${f}: ${hits.join(', ')}`] : []
  })
  expect(bad).toEqual([])
})
