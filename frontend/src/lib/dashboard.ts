import type { Payment } from './types'

export const PAID = new Set(['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'])
export const isPaid = (p: Payment) => PAID.has(p.status)

const DAY = 86_400_000

function startOfDay(d: Date): number {
  const c = new Date(d)
  c.setHours(0, 0, 0, 0)
  return c.getTime()
}

/** Payments whose createdAt falls in the last `days` days, ending today (local time). */
export function inRange(payments: Payment[], days: number, offsetDays = 0, now = new Date()) {
  const end = startOfDay(now) + DAY - offsetDays * DAY
  const start = end - days * DAY
  return payments.filter((p) => {
    const t = new Date(p.createdAt).getTime()
    return t >= start && t < end
  })
}

export interface Kpis {
  gross: number
  net: number
  refunded: number
  succeeded: number
  failed: number
  successRate: number
}

export function kpis(payments: Payment[]): Kpis {
  let gross = 0
  let refunded = 0
  let succeeded = 0
  let failed = 0
  for (const p of payments) {
    if (isPaid(p)) {
      gross += p.amountTotal
      refunded += p.amountRefunded
      succeeded++
    } else if (p.status === 'FAILED' || p.status === 'CANCELED') {
      failed++
    }
  }
  const finished = succeeded + failed
  return { gross, refunded, net: gross - refunded, succeeded, failed, successRate: finished ? succeeded / finished : 0 }
}

export interface DayPoint {
  date: Date
  gross: number
  count: number
}

export function dailySeries(payments: Payment[], days: number, now = new Date()): DayPoint[] {
  const first = startOfDay(now) - (days - 1) * DAY
  const points: DayPoint[] = Array.from({ length: days }, (_, i) => ({ date: new Date(first + i * DAY), gross: 0, count: 0 }))
  for (const p of payments) {
    if (!isPaid(p)) continue
    const idx = Math.floor((startOfDay(new Date(p.createdAt)) - first) / DAY)
    if (idx >= 0 && idx < days) {
      points[idx].gross += p.amountTotal
      points[idx].count++
    }
  }
  return points
}

/** Change from the previous period as a fraction, or null when there is nothing to compare with. */
export function change(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null
}
