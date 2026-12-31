import { slotsFor } from './Flow'

test('each digit gets its own slot, keyed by place from the right', () => {
  const a = slotsFor(4591.08, 'en-US', { style: 'currency', currency: 'USD' })
  expect(a.map((s) => s.char).join('')).toBe('$4,591.08')
  expect(a.filter((s) => s.digit !== null).map((s) => s.key)).toEqual(['d5', 'd4', 'd3', 'd2', 'd1', 'd0'])
  expect(a.filter((s) => s.frac).map((s) => s.char).join('')).toBe('.08')
  // A bigger value keeps the same keys for the same places, so those strips roll instead of remounting
  const b = slotsFor(14591.08, 'en-US', { style: 'currency', currency: 'USD' })
  const units = (x: typeof a) => x.find((s) => s.key === 'd0')!.digit
  expect(units(b)).toBe(units(a))
  expect(b.filter((s) => s.digit !== null)).toHaveLength(7)
})
