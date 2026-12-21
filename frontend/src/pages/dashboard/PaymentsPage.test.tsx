import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { DashboardDataProvider } from '../../lib/DashboardData'
import type { Payment } from '../../lib/types'
import { PaymentsPage } from './PaymentsPage'

function payment(overrides: Partial<Payment>): Payment {
  return {
    id: 'pay_1',
    status: 'SUCCEEDED',
    subtotal: 8900,
    taxAmount: 712,
    amountTotal: 9612,
    amountRefunded: 0,
    refundableAmount: 9612,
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
    ...overrides,
  }
}

const payments = [
  payment({}),
  payment({
    id: 'pay_2',
    status: 'FAILED',
    customerName: 'Leo Martins',
    customerEmail: 'leo@example.com',
    refundableAmount: 0,
    paidAt: null,
    paymentIntentId: 'pi_demo_2',
    failureMessage: 'Your card was declined.',
  }),
]

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify(payments), { status: 200 }))))
})
afterEach(() => vi.unstubAllGlobals())

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/dashboard/payments']}>
      <DashboardDataProvider>
        <PaymentsPage />
      </DashboardDataProvider>
    </MemoryRouter>,
  )
}

it('lists payments with status chips and counts', async () => {
  renderPage()
  expect(await screen.findByText('Maya Chen')).toBeInTheDocument()
  expect(screen.getByText('Leo Martins')).toBeInTheDocument()
  expect(screen.getByRole('tab', { name: /failed\s*1/i })).toBeInTheDocument()
})

it('filters by search and by status', async () => {
  renderPage()
  await screen.findByText('Maya Chen')
  await userEvent.type(screen.getByLabelText('Search payments'), 'leo')
  expect(screen.queryByText('Maya Chen')).not.toBeInTheDocument()
  await userEvent.clear(screen.getByLabelText('Search payments'))
  await userEvent.click(screen.getByRole('tab', { name: /succeeded/i }))
  expect(screen.queryByText('Leo Martins')).not.toBeInTheDocument()
})

it('opens the payment detail with a refund action', async () => {
  renderPage()
  await userEvent.click(await screen.findByText('Maya Chen'))
  const panel = screen.getByRole('dialog', { name: 'Payment details' })
  expect(within(panel).getByText('Payment succeeded')).toBeInTheDocument()
  await userEvent.click(within(panel).getByRole('button', { name: /refund/i }))
  expect(screen.getByText(/this is a sample record/i)).toBeInTheDocument()
})
