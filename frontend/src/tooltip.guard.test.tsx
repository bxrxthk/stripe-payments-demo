import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { TooltipLayer, pillWidth, tip, tipState } from './components/Tooltip'

// One tooltip for the whole app. A native title attribute or a tooltip of its own would show a
// second, different kind of tooltip, so neither may come back.
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(f) && !/\.test\./.test(f) ? [p] : []
  })

test('no element uses a native title tooltip, and no one-off tooltip is drawn', () => {
  const src = resolve(__dirname)
  for (const f of files(src)) {
    const s = readFileSync(f, 'utf8')
    expect(s, f).not.toMatch(/\stitle=\{|\stitle="/)
    expect(s, f).not.toMatch(/className=["'{`][^"'}`]*\btooltip\b/)
  }
  const css = readFileSync(resolve(src, 'styles.css'), 'utf8')
  expect(css).not.toMatch(/\.tooltip\b/)
  expect(css).not.toMatch(/content:\s*attr\(data-tip/)
})

test('the shared tooltip shows on keyboard focus, adds to the name, and closes on Escape', () => {
  vi.useFakeTimers()
  render(
    <>
      <TooltipLayer />
      <button aria-label="Refresh payments" data-tip="Refresh">
        <svg />
      </button>
      <button data-tip="Settings">Settings</button>
    </>,
  )
  const btn = screen.getByRole('button', { name: 'Refresh payments' })
  // jsdom has no :focus-visible, so a focus counts as keyboard focus here
  act(() => {
    btn.focus()
  })
  expect(tipState()).toMatchObject({ shown: true, text: 'Refresh' })
  expect(btn).toHaveAttribute('aria-describedby', 'lumora-tip')
  expect(screen.getByRole('button', { name: 'Refresh payments' })).toBeInTheDocument()
  act(() => {
    fireEvent.keyDown(document, { key: 'Escape' })
  })
  expect(tipState().shown).toBe(false)
  expect(btn).not.toHaveAttribute('aria-describedby')

  // No tooltip that only repeats a label already on screen
  act(() => {
    screen.getByRole('button', { name: 'Settings' }).focus()
  })
  expect(tipState().shown).toBe(false)

  // Drawings point it at a spot, with a second line
  act(() => {
    tip.showAt({ left: 10, top: 40, width: 8, height: 8, right: 18, bottom: 48 } as DOMRect, { text: 'Tue, Dec 29', sub: '$412.00 · 3 payments', owner: 'chart' })
  })
  expect(tipState()).toMatchObject({ shown: true, text: 'Tue, Dec 29', sub: '$412.00 · 3 payments' })
  act(() => {
    tip.hide('chart')
    vi.advanceTimersByTime(200)
  })
  expect(tipState().shown).toBe(false)
  vi.useRealTimers()
})

test('tooltip words are never cut: fractional widths round up, and long words wrap instead', () => {
  // "Expand sidebar" measured at 117.4px: the pill gets 119px, never 117
  expect(pillWidth(117.4, 260)).toEqual({ width: 119, wrap: false })
  expect(pillWidth(117, 260)).toEqual({ width: 118, wrap: false })
  // A long email wraps onto a second line inside the limit
  expect(pillWidth(338.6, 260)).toEqual({ width: 260, wrap: true })
  // And nothing in the stylesheet cuts tooltip words with an ellipsis
  const css = readFileSync(resolve(__dirname, 'styles.css'), 'utf8')
  const tipRules = css.match(/\.tip[^{]*\{[^}]*\}/g) ?? []
  expect(tipRules.length).toBeGreaterThan(5)
  for (const r of tipRules) expect(r).not.toMatch(/text-overflow/)
})
