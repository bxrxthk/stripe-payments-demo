import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { Payment, PaymentSummary } from '../lib/types'
import { DashboardPage } from './DashboardPage'

const payments: Payment[] = [
  {
    id: 'pay_1',
    status: 'SUCCEEDED',
    amountTotal: 8900,
    amountRefunded: 0,
    refundableAmount: 8900,
    currency: 'usd',
    customerEmail: 'maya@example.com',
    customerName: 'Maya Chen',
    cardBrand: 'visa',
    cardLast4: '4242',
    failureMessage: null,
    paymentIntentId: 'pi_demo_1',
    items: [{ productId: 'desk-lamp', name: 'Halo Desk Lamp', unitAmount: 8900, quantity: 1 }],
    createdAt: '2026-12-20T10:00:00Z',
    paidAt: '2026-12-20T10:00:40Z',
  },
  {
    id: 'pay_2',
    status: 'FAILED',
    amountTotal: 3900,
    amountRefunded: 0,
    refundableAmount: 0,
    currency: 'usd',
    customerEmail: null,
    customerName: null,
    cardBrand: null,
    cardLast4: null,
    failureMessage: 'Your card was declined.',
    paymentIntentId: null,
    items: [],
    createdAt: '2026-12-20T09:00:00Z',
    paidAt: null,
  },
]

const summary: PaymentSummary = {
  currency: 'usd',
  grossVolume: 8900,
  refundedVolume: 0,
  netVolume: 8900,
  succeededCount: 1,
  refundedCount: 0,
  failedCount: 1,
  pendingCount: 0,
  successRate: 0.5,
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(new Response(JSON.stringify(url.includes('summary') ? summary : payments), { status: 200 })),
    ),
  )
})

afterEach(() => vi.unstubAllGlobals())

it('shows totals and the payments table', async () => {
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )

  expect(await screen.findByText('Maya Chen')).toBeInTheDocument()
  expect(screen.getByText('Visa •••• 4242')).toBeInTheDocument()
  expect(screen.getByText('50.0%')).toBeInTheDocument()

  const rows = screen.getAllByRole('row')
  // header + 2 payments; only the succeeded one can be refunded
  expect(rows).toHaveLength(3)
  expect(within(rows[1]).getByRole('button', { name: /refund/i })).toBeInTheDocument()
  expect(within(rows[2]).queryByRole('button', { name: /refund/i })).not.toBeInTheDocument()
})

it('does not allow refunding sample records', async () => {
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
  await userEvent.click(await screen.findByRole('button', { name: /refund/i }))
  expect(screen.getByText(/this is a sample record/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /refund \$89\.00/i })).toBeDisabled()
})
