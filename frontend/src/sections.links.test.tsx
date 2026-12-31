import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

// The Shop and How it works links in the top bar, hero and footer scroll to their section on the
// home page, and open the home page at it from anywhere else in the shop.
const scrollTo = vi.fn()
beforeAll(() => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = scrollTo as never
})
beforeEach(() => {
  scrollTo.mockClear()
  delete document.documentElement.dataset.motion
})

function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>
}

async function shop(path: string) {
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
  const { ShopLayout } = await import('./layouts/ShopLayout')
  const { ShopPage } = await import('./pages/ShopPage')
  const { CartProvider } = await import('./lib/CartContext')
  render(
    <CartProvider>
      <MemoryRouter initialEntries={[path]}>
        <Where />
        <Routes>
          <Route element={<ShopLayout />}>
            <Route index element={<ShopPage />} />
            <Route path="*" element={<p>Not here</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </CartProvider>,
  )
}

test('Shop in the top bar scrolls smoothly to the collection on the home page', async () => {
  await shop('/')
  const nav = screen.getByRole('navigation', { name: 'Main' })
  const link = within(nav).getByRole('link', { name: 'Shop' })
  expect(link).toHaveAttribute('aria-current', 'page')
  await userEvent.click(link)
  expect(scrollTo).toHaveBeenCalledWith({ top: expect.any(Number), behavior: 'smooth' })
  expect(screen.getByTestId('where')).toHaveTextContent(/^\/$/)
})

test('How it works, the footer links and Shop the collection use the same scroll', async () => {
  await shop('/')
  const user = userEvent.setup()
  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'How it works' }))
  await user.click(within(screen.getByRole('navigation', { name: 'Footer' })).getByRole('link', { name: 'Shop' }))
  await user.click(within(screen.getByRole('navigation', { name: 'Footer' })).getByRole('link', { name: 'How it works' }))
  await user.click(screen.getByRole('link', { name: 'Shop the collection' }))
  expect(scrollTo).toHaveBeenCalledTimes(4)
})

test('with Motion set to Reduced the jump is instant', async () => {
  document.documentElement.dataset.motion = 'reduced'
  await shop('/')
  await userEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Shop' }))
  expect(scrollTo).toHaveBeenCalledWith({ top: expect.any(Number), behavior: 'auto' })
})

test('from another shop page, Shop opens the home page at the collection', async () => {
  await shop('/somewhere')
  expect(screen.getByText('Not here')).toBeInTheDocument()
  const link = within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Shop' })
  expect(link).not.toHaveAttribute('aria-current')
  await userEvent.click(link)
  expect(screen.getByTestId('where')).toHaveTextContent(/^\/$/)
  await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: expect.any(Number), behavior: 'smooth' }))
})
