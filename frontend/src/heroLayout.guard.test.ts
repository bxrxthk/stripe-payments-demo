import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// The Overview hero on phones: the wallet is pinned at the right beside the amount (so the cents run
// over it and the smart inversion shows), and the badges stay below in the normal flow. A later rule
// that puts the wallet back in the flow on phones drops it under the text and onto the badges.
const css = readFileSync(resolve(__dirname, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

type Decl = { media: string; prop: string; value: string }
function declsFor(selector: string): Decl[] {
  const out: Decl[] = []
  const media: string[] = []
  let i = 0
  let buf = ''
  const stack: string[] = []
  while (i < css.length) {
    const ch = css[i++]
    if (ch === '{') {
      const head = buf.trim()
      buf = ''
      stack.push(head)
      if (head.startsWith('@')) media.push(head)
    } else if (ch === '}') {
      const head = stack.pop() ?? ''
      if (head.startsWith('@')) media.pop()
      else if (head.split(',').map((x) => x.trim()).includes(selector)) {
        for (const d of buf.split(';')) {
          const [prop, ...v] = d.split(':')
          if (prop?.trim()) out.push({ media: media.join(' '), prop: prop.trim(), value: v.join(':').trim() })
        }
      }
      buf = ''
    } else buf += ch
  }
  return out
}

const appliesOnPhone = (media: string) => !/min-width/.test(media) && !/@container/.test(media)

test('on a phone the hero wallet is pinned at the right of the amount, not dropped into the flow', () => {
  const pos = declsFor('.ov-hero-art').filter((d) => d.prop === 'position' && appliesOnPhone(d.media))
  // The last position that applies at 402 px wide must be the phone rule's absolute one.
  expect(pos.at(-1)).toEqual({ media: '@media (max-width: 640px)', prop: 'position', value: 'absolute' })
  const phone = declsFor('.ov-hero-art').filter((d) => d.media === '@media (max-width: 640px)')
  const get = (p: string) => phone.find((d) => d.prop === p)?.value
  expect(get('right')).toBe('-24px')
  expect(get('top')).toBe('54px')
  expect(get('width')).toBe('46%')
})

test('the amount and its text sit above the wallet, and the badges stay in the normal flow', () => {
  const copy = declsFor('.ov-hero-copy')
  expect(copy.some((d) => d.prop === 'z-index' && d.value === '1')).toBe(true)
  const actions = declsFor('.ov-actions').filter((d) => d.prop === 'position')
  expect(actions.every((d) => d.value === 'relative' || d.value === 'static')).toBe(true)
})

test('the sidebar button tip shows its words only, with no key symbol', () => {
  const tip = declsFor('.rail-edge::after').find((d) => d.prop === 'content')
  expect(tip?.value).toBe('attr(data-tip)')
})
