import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// End-to-end flow on the preview build: shop, bag, checkout, pay, receipt, dashboard.
beforeAll(() => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = () => {}
})

test('a shopper can buy with a wallet and the order shows on the dashboard', async () => {
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
  const { default: App } = await import('./App')
  const user = userEvent.setup()
  render(<App />)

  // Hero and collection render
  expect(screen.getByRole('heading', { name: 'Lumora' })).toBeInTheDocument()
  await user.click(await screen.findByRole('button', { name: 'Add Halo Desk Lamp to bag' }))
  await user.click(screen.getByRole('button', { name: 'Add Studio Mug to bag' }))
  expect(screen.getByRole('status')).toHaveTextContent('Studio Mug added')

  // Bag opens and lists both items
  await user.click(screen.getByRole('button', { name: 'Open bag, 2 items' }))
  const bag = screen.getByRole('dialog', { name: 'Your bag' })
  expect(within(bag).getByText('Halo Desk Lamp')).toBeInTheDocument()
  expect(within(bag).getByText('Studio Mug')).toBeInTheDocument()
  await user.click(within(bag).getByRole('button', { name: /Go to checkout/ }))

  // Checkout: switch methods, pay by wallet
  await screen.findByRole('tab', { name: /UPI/ })
  await user.click(screen.getByRole('tab', { name: /UPI/ }))
  expect(screen.getByLabelText(/UPI ID/)).toBeInTheDocument()
  // Round 5: the bank handle chips under the UPI ID
  expect(screen.getByText(/@okhdfcbank/)).toBeInTheDocument()
  await user.click(screen.getByRole('tab', { name: /Wallet/ }))
  await user.type(screen.getByLabelText(/Email for your receipt/), 'maya@example.com')
  await user.click(screen.getByRole('button', { name: /^Pay \$115\.56/ }))

  expect(await screen.findByRole('heading', { name: 'Payment successful' }, { timeout: 8000 })).toBeInTheDocument()

  // The new order heads the dashboard's live feed, and its email shows in the payments list
  await user.click(screen.getByRole('link', { name: 'See it in the dashboard' }))
  expect(await screen.findByText('Latest payments', undefined, { timeout: 4000 })).toBeInTheDocument()
  expect((await screen.findAllByText('Test Customer')).length).toBeGreaterThan(0)
  await user.click(screen.getByRole('link', { name: 'See all' }))
  expect((await screen.findAllByText('maya@example.com', undefined, { timeout: 4000 })).length).toBeGreaterThan(0)
}, 20000)

test('a merchant can convert part of the USD balance to rupees', async () => {
  const { default: App } = await import('./App')
  const user = userEvent.setup()
  window.history.pushState({}, '', '/')
  render(<App />)
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  await user.click((await screen.findAllByRole('link', { name: 'Convert' }, { timeout: 4000 }))[0])

  const amount = await screen.findByLabelText('Amount in US dollar', undefined, { timeout: 8000 })
  await user.type(amount, '10')
  expect(screen.getByLabelText('You get, in Indian rupee')).toHaveTextContent('854.50')
  expect(screen.getByText(/1 USD/)).toHaveTextContent('1 USD 85.45 INR')

  // Flip the pair, then flip back
  await user.click(screen.getByRole('button', { name: /^Swap/ }))
  expect(screen.getByLabelText('Amount in Indian rupee')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /^Swap/ }))

  // Hold the button with the keyboard until it fills
  const hold = screen.getByRole('button', { name: /Hold to convert/ })
  hold.focus()
  await user.keyboard('[Space>]')
  await new Promise((r) => setTimeout(r, 1400))
  await user.keyboard('[/Space]')
  expect(await screen.findByText(/Sample only, no money moved/)).toBeInTheDocument()
  expect(screen.getAllByText('USD to INR').length).toBe(1)
}, 20000)


test('a merchant can filter payments and hold to refund part of one', async () => {
  const { default: App } = await import('./App')
  const user = userEvent.setup()
  window.history.pushState({}, '', '/')
  render(<App />)
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  await user.click((await screen.findAllByRole('link', { name: 'Payments' }, { timeout: 4000 }))[0])

  // Only paid ones, then the first of them
  await user.click(await screen.findByRole('tab', { name: /^Paid/ }, { timeout: 8000 }))
  const list = screen.getByRole('region', { name: 'Payments' })
  const first = within(list).getAllByRole('button').find((b) => b.classList.contains('py-row'))!
  expect(first).toHaveTextContent('Succeeded')
  await user.click(first)

  // Half of it, held with the keyboard until the button fills
  await user.click(screen.getByRole('radio', { name: 'Part of it' }))
  await user.click(screen.getByRole('button', { name: '50%' }))
  expect(screen.getByText(/goes back/)).toBeInTheDocument()
  const hold = screen.getByRole('button', { name: /Hold to refund/ })
  hold.focus()
  await user.keyboard('[Space>]')
  await new Promise((r) => setTimeout(r, 1400))
  await user.keyboard('[/Space]')
  expect(await screen.findByText(/Refund sent/, undefined, { timeout: 4000 })).toBeInTheDocument()
  expect(screen.getAllByText('Partial refund').length).toBeGreaterThan(0)
}, 20000)

test('the sidebar collapses from its edge button and with the [ key', async () => {
  const { default: App } = await import('./App')
  const user = userEvent.setup()
  window.history.pushState({}, '', '/')
  render(<App />)
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  const edge = await screen.findByRole('button', { name: 'Collapse sidebar' }, { timeout: 4000 })
  expect(edge).toHaveAttribute('aria-expanded', 'true')
  await user.click(edge)
  expect(screen.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false')
  expect(document.querySelector('.desk')).toHaveClass('is-collapsed')
  // The [ key opens it again, but not while typing in a field
  await user.keyboard('[[')
  expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
  expect(document.querySelector('.desk')).not.toHaveClass('is-collapsed')
  // The minimal logo still links home to the overview
  expect(screen.getByRole('link', { name: 'Dashboard overview' })).toBeInTheDocument()
}, 20000)
