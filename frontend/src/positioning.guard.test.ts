import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// jsdom lays nothing out, so a box placed with position: absolute whose parent isn't positioned
// passes every behaviour test while landing somewhere else on the page (it once spread the
// receive box over both Convert cards). This reads the stylesheet instead: every absolutely
// placed part of Convert and Settings needs a positioned parent of its own.
const css = readFileSync(resolve(__dirname, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

function rules() {
  const out: { sel: string; body: string }[] = []
  let buf = ''
  const stack: string[] = []
  for (const ch of css) {
    if (ch === '{') {
      stack.push(buf.trim())
      buf = ''
    } else if (ch === '}') {
      const head = stack.pop() ?? ''
      if (!head.startsWith('@') && buf.includes(':')) for (const sel of head.split(',')) out.push({ sel: sel.trim(), body: buf })
      buf = ''
    } else buf += ch
  }
  return out
}

const all = rules()
const positioned = new Set(
  all.filter((r) => /(^|;)\s*position\s*:\s*(relative|absolute|fixed|sticky)/.test(r.body)).flatMap((r) => {
    const last = r.sel.split(/\s+/).at(-1)!
    return [r.sel, last, last.replace(/:(hover|focus-visible|active)$/, '')]
  }),
)

test('every absolutely placed part of Convert and Settings sits in a positioned parent', () => {
  const placed = all.filter((r) => /^\.(cv|st)-/.test(r.sel.split(/\s+/)[0]) && /(^|;)\s*position\s*:\s*absolute/.test(r.body))
  expect(placed.length).toBeGreaterThan(3)
  const orphans = placed.filter((r) => {
    const pseudo = r.sel.match(/^(.*?)::?(before|after)$/)
    const parts = r.sel.split(/\s+/)
    // A ::before or ::after is placed against its own element; anything else against its parent.
    const parent = pseudo ? pseudo[1] : parts.slice(0, -1).join(' ')
    if (!parent) return false
    const lastOfParent = parent.split(/\s+/).at(-1)!.replace(/\.(is-[\w-]+|active|on)$/, '')
    return !positioned.has(parent) && !positioned.has(lastOfParent) && !positioned.has(parent.split(/\s+/).at(-1)!)
  })
  expect(orphans.map((o) => o.sel)).toEqual([])
})
