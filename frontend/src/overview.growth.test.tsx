import { change, hasFullPreviousPeriod, inRange, kpis } from './lib/dashboard'
import type { Payment } from './lib/types'

// Overview's growth chips: no wild figures from a sliver of data, and believable ones on the demo.
const at = (daysAgo: number, amount = 5000): Payment =>
  ({
    id: `p${daysAgo}-${amount}`,
    status: 'SUCCEEDED',
    subtotal: amount,
    taxAmount: 0,
    amountTotal: amount,
    amountRefunded: 0,
    refundableAmount: amount,
    currency: 'usd',
    items: [],
    createdAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
  }) as unknown as Payment

test('a previous period the data only just reaches is not compared', () => {
  // Two weeks of sales and one small payment 14 days and a bit ago: the old +8,656% case
  const rows = [...Array.from({ length: 14 }, (_, d) => at(d, 20000)), at(14.2, 300)]
  expect(hasFullPreviousPeriod(rows, 14)).toBe(false)
  expect(hasFullPreviousPeriod(rows, 7)).toBe(true)
  expect(hasFullPreviousPeriod([], 7)).toBe(false)
})

test('the demo data gives every period a whole earlier period, with believable growth', async () => {
  vi.resetModules()
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
  const payments = (await (await fetch('/api/payments')).json()) as Payment[]
  for (const days of [7, 14, 30]) {
    expect(hasFullPreviousPeriod(payments, days)).toBe(true)
    const d = change(kpis(inRange(payments, days)).net, kpis(inRange(payments, days, days)).net)
    expect(d).not.toBeNull()
    expect(Math.abs(d!)).toBeLessThan(1.5)
    // For the report
    console.log(`growth ${days}d: ${(d! * 100).toFixed(0)}%`)
  }
})
