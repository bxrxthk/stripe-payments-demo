import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

// Page not found: the hero's reader with the card declined, words that say nothing was charged,
// and a way back. Unknown addresses under /dashboard land here too.
beforeAll(() => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = (() => {}) as never
})

async function at(path: string) {
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
  const { ShopLayout } = await import('./layouts/ShopLayout')
  const { NotFoundPage } = await import('./pages/NotFoundPage')
  const { CartProvider } = await import('./lib/CartContext')
  render(
    <CartProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<ShopLayout />}>
            <Route index element={<p>Shop home</p>} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="dashboard" element={<p>Dashboard</p>}>
            <Route index element={<p>Overview</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </CartProvider>,
  )
}

test('a made-up address shows the declined reader, says nothing was charged, and links back', async () => {
  await at('/abc')
  expect(screen.getByRole('heading', { level: 1, name: "This page doesn't exist." })).toBeInTheDocument()
  expect(screen.getByText(/Nothing was charged/)).toBeInTheDocument()
  const scene = document.querySelector('.nf-scene')!
  expect(scene).toHaveAttribute('aria-hidden', 'true')
  expect(scene.querySelector('.hs-reader')).not.toBeNull()
  expect(scene.querySelector('.hs-screen u.hs-bad')).not.toBeNull()
  expect(scene.textContent).toContain('Declined')
  expect(scene.textContent).toContain('404')
  expect(scene.textContent).not.toMatch(/\$|Paid/)
  // Header and footer stay
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  expect(screen.getByRole('navigation', { name: 'Footer' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Back to the shop' }))
  expect(screen.getByText('Shop home')).toBeInTheDocument()
})

test('declined: the four lights turn red with the cross; the hero keeps them green', async () => {
  await at('/abc')
  const scene = document.querySelector('.nf-scene')!
  const red = scene.querySelectorAll('.hs-led-bad i')
  expect(red).toHaveLength(4)
  // Same moment as the cross, after the green read lights (last at 2.2s)
  const cross = scene.querySelector('.hs-screen u.hs-bad') as HTMLElement
  for (const i of red) expect((i as HTMLElement).style.getPropertyValue('--dl')).toBe(cross.style.getPropertyValue('--dl'))
  expect(cross.style.getPropertyValue('--dl')).toBe('2.32s')
  const css = readFileSync(join(__dirname, 'styles.css'), 'utf8')
  expect(css).toMatch(/\.hs-led-bad i \{ background: var\(--hs-bad\); \}/)
  // No opacity on the red lights outside the animation, so the still picture shows them red
  expect(css).not.toMatch(/\.hs-led-bad[^{]*\{[^}]*opacity/)
  const hero = readFileSync(join(__dirname, 'components', 'hero', 'HeroStage.tsx'), 'utf8')
  expect(hero).toMatch(/<ReaderDevice before="Halo Desk Lamp" figure="\$96\.12" \/>/)
})

test('an unknown address under /dashboard lands on the same page', async () => {
  await at('/dashboard/nope')
  expect(screen.getByRole('heading', { level: 1, name: "This page doesn't exist." })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Open the dashboard' })).toHaveAttribute('href', '/dashboard')
})

test('the preview, which has no address bar, links to it from the footer', async () => {
  await at('/')
  const footer = screen.getByRole('navigation', { name: 'Footer' })
  await userEvent.click(within(footer).getByRole('link', { name: 'Page not found' }))
  expect(screen.getByRole('heading', { level: 1, name: "This page doesn't exist." })).toBeInTheDocument()
})

test('the hero and this page share one reader, and the cross uses the failed colour', () => {
  const hero = readFileSync(join(__dirname, 'components', 'hero', 'HeroStage.tsx'), 'utf8')
  const nf = readFileSync(join(__dirname, 'pages', 'NotFoundPage.tsx'), 'utf8')
  for (const f of [hero, nf]) expect(f).toMatch(/import \{[^}]*ReaderDevice[^}]*\} from '[^']*ReaderScene'/)
  expect(hero).not.toMatch(/<svg className="hs-reader"/)
  const css = readFileSync(join(__dirname, 'styles.css'), 'utf8')
  expect(css).toMatch(/--hs-bad: #ff7a70;/)
  expect(css).toMatch(/--danger: #ff7a70;/)
  expect(css).toMatch(/\.hs-screen u\.hs-bad \{ background: var\(--hs-bad\)/)
})
