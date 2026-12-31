import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The tab icon: browsers drop an SVG favicon that isn't strict XML, so it must parse cleanly,
// and Safari and phone home screens get PNGs of the same drawing.
const pub = join(__dirname, '..', 'public')

test('favicon.svg is strict XML with just the tile, the L and the dot', () => {
  const svg = readFileSync(join(pub, 'favicon.svg'), 'utf8')
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  expect(doc.getElementsByTagName('parsererror')).toHaveLength(0)
  const root = doc.documentElement
  expect(root.tagName).toBe('svg')
  expect([...root.children].map((c) => c.tagName)).toEqual(['rect', 'path', 'circle'])
  expect(svg).not.toMatch(/<defs|display="none"|hidden/)
})

test('PNG fallbacks exist and are linked, with the touch icon filling its square', () => {
  const png = (f: string) => readFileSync(join(pub, f))
  const size = (b: Buffer) => [b.readUInt32BE(16), b.readUInt32BE(20)]
  const sig = '89504e470d0a1a0a'
  expect(png('favicon-32.png').subarray(0, 8).toString('hex')).toBe(sig)
  expect(size(png('favicon-32.png'))).toEqual([32, 32])
  expect(size(png('apple-touch-icon.png'))).toEqual([180, 180])
  const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8')
  expect(html).toContain('<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />')
  expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />')
  expect(html).toContain('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />')
})
