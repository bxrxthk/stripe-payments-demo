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
