import { describe, expect, it } from 'vitest'
import type { Payment, PaymentStatus } from './types'
import { OUTCOMES, inPeriod, matchesQuery, outcomeFromParam, totals } from './workspace'

function payment(id: string, status: PaymentStatus, amount: number, refunded = 0, daysAgo = 0): Payment {
  const created = new Date('2026-06-10T12:00:00Z')
  created.setDate(created.getDate() - daysAgo)
  return {
    id,
    status,
    subtotal: amount,
    taxAmount: 0,
    amountTotal: amount,
    amountRefunded: refunded,
    refundableAmount: amount - refunded,
    currency: 'usd',
    customerEmail: `${id}@example.com`,
    customerName: `Customer ${id}`,
    cardBrand: 'visa',
    cardLast4: '4242',
    failureMessage: null,
    paymentIntentId: `pi_${id}`,
    items: [{ productId: 'lamp', name: 'Arc Desk Lamp', unitAmount: amount, quantity: 1 }],
    createdAt: created.toISOString(),
    paidAt: status === 'FAILED' ? null : created.toISOString(),
  }
}

const rows = [
  payment('a', 'SUCCEEDED', 10000),
  payment('b', 'PARTIALLY_REFUNDED', 5000, 2000, 2),
  payment('c', 'REFUNDED', 3000, 3000, 10),
  payment('d', 'FAILED', 9000, 0, 1),
  payment('e', 'PENDING', 4000, 0, 40),
]

describe('workspace totals', () => {
  it('adds up exactly the rows it is given', () => {
    expect(totals(rows)).toEqual({
      count: 5,
      received: 18000,
      refunded: 5000,
      kept: 13000,
      paidCount: 3,
      failedCount: 1,
    })
  })

  it('recomputes after filtering instead of reusing the overall figures', () => {
    const viaStatus = rows.filter((p) => OUTCOMES.find((o) => o.value === 'refunded')!.match(p.status))
    expect(totals(viaStatus)).toMatchObject({ count: 2, received: 8000, refunded: 5000, kept: 3000 })
  })
})

describe('workspace filters', () => {
  const now = new Date('2026-06-10T18:00:00Z')

  it('keeps only payments inside the period', () => {
    expect(inPeriod(rows, '7d', now).map((p) => p.id)).toEqual(['a', 'b', 'd'])
    expect(inPeriod(rows, '30d', now).map((p) => p.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(inPeriod(rows, 'all', now)).toHaveLength(5)
  })

  it('finds payments by name, email, card digits, item or amount', () => {
    expect(matchesQuery(rows[0], 'customer a')).toBe(true)
    expect(matchesQuery(rows[0], '4242')).toBe(true)
    expect(matchesQuery(rows[0], 'desk lamp')).toBe(true)
    expect(matchesQuery(rows[0], '100.00')).toBe(true)
    expect(matchesQuery(rows[0], 'nobody')).toBe(false)
  })

  it('reads old status links as the new outcome tabs', () => {
    expect(outcomeFromParam('FAILED')).toBe('failed')
    expect(outcomeFromParam('PARTIALLY_REFUNDED')).toBe('refunded')
    expect(outcomeFromParam(null)).toBe('all')
  })
})
