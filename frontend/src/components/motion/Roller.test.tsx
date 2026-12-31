import { act, render } from '@testing-library/react'
import { Roller } from './Flow'

const rows = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('.roll-strip')].map((s) => Number(s.style.getPropertyValue('--row')))
const fmt = { style: 'currency', currency: 'USD' } as const
const frames = async (n: number) => {
  for (let i = 0; i < n; i++) await act(() => new Promise((r) => requestAnimationFrame(() => r(null))))
}

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
})

test('reels start on zero, then spin three turns onto the final digits, and stay there', async () => {
  const { container, rerender } = render(<Roller value={42.5} locale="en-US" format={fmt} fromZero />)
  expect(rows(container)).toEqual([0, 0, 0, 0])
  expect(container.querySelector('.roll')).toHaveClass('is-set')
  await frames(3)
  expect(rows(container)).toEqual([34, 32, 35, 30])
  expect(container.querySelector('.roll')).not.toHaveClass('is-set')
  // A new value: the reels sit on the old digits for one frame, then spin onto the new ones
  rerender(<Roller value={17.09} locale="en-US" format={fmt} fromZero />)
  expect(rows(container)).toEqual([4, 2, 5, 0])
  await frames(3)
  expect(rows(container)).toEqual([31, 37, 30, 39])
  // Reels farther right spin longer, so they stop left to right
  const spins = [...container.querySelectorAll<HTMLElement>('.roll-strip')].map((s) => parseInt(s.style.getPropertyValue('--spin')))
  expect([...spins].sort((a, b) => a - b)).toEqual(spins)
  const laidOut = [...container.querySelectorAll('.roll-sym, .roll-place')].map((e) => e.textContent).join('')
  expect(laidOut).toBe('$17.09')
})
