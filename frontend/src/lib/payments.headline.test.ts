import { HEADLINE_LABELS, OUTCOMES, headline, totals } from './workspace'
import { chipScrollTarget } from './chipScroll'
import type { Payment, PaymentStatus } from './types'

const pay = (status: PaymentStatus, total: number, refunded = 0) =>
  ({ id: `${status}-${total}`, status, amountTotal: total, amountRefunded: refunded }) as unknown as Payment

const rows = [
  pay('SUCCEEDED', 10_000),
  pay('SUCCEEDED', 2_500),
  pay('PARTIALLY_REFUNDED', 8_000, 3_000),
  pay('REFUNDED', 4_000, 4_000),
  pay('FAILED', 6_000),
  pay('FAILED', 1_500),
  pay('PENDING', 900),
  pay('CANCELED', 700),
]

test('each status filter has its own words over the big amount', () => {
  expect(OUTCOMES.map((o) => headline(rows, o.value).label)).toEqual([
    'You kept',
    'Paid',
    'Sent back',
    "Didn't go through",
    'Not finished yet',
  ])
  expect(Object.keys(HEADLINE_LABELS)).toEqual(OUTCOMES.map((o) => o.value))
})

test('the big amounts add up with the cards across the filters', () => {
  const sum = totals(rows)
  const h = (o: Parameters<typeof headline>[1]) => headline(rows, o).amount
  // All is what was kept: paid in, less refunds, matching the cards
  expect(h('all')).toBe(sum.kept)
  expect(h('all')).toBe(sum.received - sum.refunded)
  // What went back is exactly the Refunded card
  expect(h('refunded')).toBe(sum.refunded)
  // Kept = fully paid + what stayed of the refunded ones
  expect(h('paid') + (8_000 - 3_000) + (4_000 - 4_000)).toBe(h('all'))
  // Failed and unfinished amounts are what was asked for, never part of what was kept
  expect(h('failed')).toBe(7_500)
  expect(h('open')).toBe(1_600)
  expect(sum.received).toBe(h('paid') + 8_000 + 4_000)
})

test('the chip row slides right to a far chip and back to the start for All', () => {
  const row = { rowWidth: 360, scrollWidth: 620, chipWidth: 130 }
  // Failed sits off screen to the right: centre it, as far as the row goes
  expect(chipScrollTarget({ ...row, scrollLeft: 0, chipLeft: 300, first: false })).toBe(185)
  expect(chipScrollTarget({ ...row, scrollLeft: 0, chipLeft: 380, first: false })).toBe(260)
  // Paid sits off screen to the left after that: bring it back (clamped at the start)
  expect(chipScrollTarget({ ...row, scrollLeft: 260, chipLeft: 70, first: false })).toBe(0)
  // All always goes back to the start
  expect(chipScrollTarget({ ...row, scrollLeft: 180, chipLeft: 0, first: true })).toBe(0)
  // Already fully in view, or nothing to scroll: leave it
  expect(chipScrollTarget({ ...row, scrollLeft: 0, chipLeft: 120, first: false })).toBeNull()
  expect(chipScrollTarget({ rowWidth: 700, scrollWidth: 620, chipWidth: 130, scrollLeft: 0, chipLeft: 380, first: false })).toBeNull()
})
