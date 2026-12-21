import { isPaid } from './dashboard'
import type { Payment, PaymentStatus } from './types'

export type Period = 'today' | '7d' | '30d' | 'all'
export type Outcome = 'all' | 'paid' | 'refunded' | 'failed' | 'open'

export const PERIODS: { value: Period; label: string; days: number | null }[] = [
  { value: 'today', label: 'Today', days: 1 },
  { value: '7d', label: '7 days', days: 7 },
  { value: '30d', label: '30 days', days: 30 },
  { value: 'all', label: 'All time', days: null },
]

export const OUTCOMES: { value: Outcome; label: string; match: (s: PaymentStatus) => boolean }[] = [
  { value: 'all', label: 'All', match: () => true },
  { value: 'paid', label: 'Paid', match: (s) => s === 'SUCCEEDED' },
  { value: 'refunded', label: 'Refunded', match: (s) => s === 'REFUNDED' || s === 'PARTIALLY_REFUNDED' },
  { value: 'failed', label: 'Failed', match: (s) => s === 'FAILED' },
  { value: 'open', label: 'Unfinished', match: (s) => s === 'PENDING' || s === 'CANCELED' },
]

export function outcomeFromParam(value: string | null): Outcome {
  switch (value) {
    case 'SUCCEEDED':
    case 'paid':
      return 'paid'
    case 'REFUNDED':
    case 'PARTIALLY_REFUNDED':
    case 'refunded':
      return 'refunded'
    case 'FAILED':
    case 'failed':
      return 'failed'
    case 'PENDING':
    case 'CANCELED':
    case 'open':
      return 'open'
    default:
      return 'all'
  }
}

export function inPeriod(payments: Payment[], period: Period, now = new Date()): Payment[] {
  const days = PERIODS.find((p) => p.value === period)!.days
  if (days === null) return payments
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (days - 1))
  return payments.filter((p) => new Date(p.createdAt) >= start)
}

export function matchesQuery(p: Payment, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const fields = [p.customerName, p.customerEmail, p.id, p.paymentIntentId, p.cardLast4, ...p.items.map((i) => i.name)]
  return fields.some((f) => f?.toLowerCase().includes(q)) || (p.amountTotal / 100).toFixed(2).includes(q)
}

/** Totals for exactly the rows on screen, so the summary always adds up to the list. */
export interface Totals {
  count: number
  received: number
  refunded: number
  kept: number
  paidCount: number
  failedCount: number
}

export function totals(rows: Payment[]): Totals {
  let received = 0
  let refunded = 0
  let paidCount = 0
  let failedCount = 0
  for (const p of rows) {
    if (isPaid(p)) {
      received += p.amountTotal
      refunded += p.amountRefunded
      paidCount++
    } else if (p.status === 'FAILED') {
      failedCount++
    }
  }
  return { count: rows.length, received, refunded, kept: received - refunded, paidCount, failedCount }
}
