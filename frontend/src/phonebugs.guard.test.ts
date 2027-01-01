import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Guards for three bugs Barry found on his phone (Jan 1). jsdom can't lay pages out, so these
// check the CSS rules that fixed them.
const css = readFileSync(join(__dirname, 'styles.css'), 'utf8')
const coin = readFileSync(join(__dirname, 'components', 'dashboard', 'Coin.tsx'), 'utf8')
const rule = (sel: string) => {
  const all = [...css.matchAll(new RegExp(`(^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`, 'g'))]
  return all.map((m) => m[2]).join('\n')
}

test('the slider marks: the pill wraps only the label, with even padding, and the tick sits above it', () => {
  const end = rule('.cv-steps button.is-end')
  expect(end).not.toMatch(/padding/)
  expect(end).toMatch(/translateX\(calc\(-100% \+ 4px\)\)/)
  expect(css).not.toMatch(/\.cv-steps button\.is-end::before/)
  expect(rule('.cv-steps button.is-on > span')).toMatch(/background: var\(--brand-soft\)/)
  expect(rule('.cv-steps button > span')).toMatch(/padding: 6px 9px/)
  const src = readFileSync(join(__dirname, 'pages', 'dashboard', 'ConvertPage.tsx'), 'utf8')
  expect(src).toMatch(/<span>\{p\}%<\/span>/)
})

test("the coin's dark edge is not cut flat at the bottom of its box", () => {
  expect(rule('.coin')).toMatch(/overflow:\s*visible/)
  expect(coin).toMatch(/overflow="visible"/)
})

test('the refund amount field cannot widen the record past a phone screen', () => {
  expect(rule('.py-money-field input')).toMatch(/width:\s*0/)
  expect(css).toMatch(/@container py \(max-width: 900px\) \{\s*\.py-split \{[^}]*grid-template-columns: minmax\(0, 1fr\)/)
})
