import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// Guards for what Barry asked for in round 5, so a later change can't quietly drop one.
const scrolls: number[] = []
beforeAll(async () => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = ((o: ScrollToOptions) => scrolls.push(o?.top ?? 0)) as never
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
})

async function openDashboard() {
  const { default: App } = await import('./App')
  const user = userEvent.setup()
  window.history.pushState({}, '', '/')
  render(<App />)
  return user
}

test('the shop has no sample-data banner, and the hero card number is four groups', async () => {
  await openDashboard()
  expect(screen.queryByText(/Interactive preview with sample data/)).not.toBeInTheDocument()
  const num = document.querySelector('.hs-card-num')!
  expect(num.querySelectorAll('span')).toHaveLength(4)
})

test('the logo name is LUMORA in the footer lettering, and the footer says nothing twice', async () => {
  await openDashboard()
  const css = readFileSync(join(__dirname, 'styles.css'), 'utf8')
  const rule = css.match(/\.logo-word \{\s*\/\*[\s\S]*?\*\/([^}]*)\}/)![1]
  expect(rule).toMatch(/font: 700 var\(--t-logo\)\/1 var\(--font\)/)
  expect(rule).toMatch(/text-transform: uppercase/)
  expect(rule).toMatch(/letter-spacing: -0\.025em/)
  // One definition: other .logo-word rules only set colour or show and hide it
  const others = [...css.matchAll(/\.logo-word[^{,]*\{([^}]*)\}/g)].map((m) => m[1]).filter((b) => !b.includes('The logo name'))
  expect(others.length).toBeGreaterThan(3)
  for (const b of others) expect(b).not.toMatch(/font|letter-spacing/)
  const header = document.querySelector('.r5-header .logo-word')!
  expect(header.textContent).toBe('Lumora')
  expect(screen.getByRole('link', { name: 'Lumora home' })).toBeInTheDocument()
  const footer = document.querySelector('.r5-footer')!
  expect(footer.querySelector('.logo')).toBeNull()
  expect(footer.textContent).not.toMatch(/test mode/)
  expect(document.querySelector('.r5-note')!.textContent).toMatch(/Stripe test mode/)
})

test('the footer offers the test card to copy, what it is built with, the links and who made it', async () => {
  await openDashboard()
  const footer = document.querySelector('.r5-footer') as HTMLElement
  const writeText = vi.fn(() => Promise.resolve())
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  const f = within(footer)
  expect(f.getByRole('heading', { name: 'Try a payment' })).toBeInTheDocument()
  await userEvent.click(f.getByRole('button', { name: 'Copy test card number 4242 4242 4242 4242' }))
  expect(writeText).toHaveBeenCalledWith('4242424242424242')
  expect(await f.findByText('Copied')).toHaveAttribute('aria-live', 'polite')
  expect(f.getByRole('heading', { name: 'Built with' })).toBeInTheDocument()
  expect(f.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Stripe', 'React', 'Spring Boot'])
  const links = within(f.getByRole('navigation', { name: 'Footer' })).getAllByRole('link').map((a) => a.textContent)
  expect(links).toEqual(['Shop', 'How it works', 'Dashboard'])
  expect(f.getByText('Made by Bharathkumar K')).toBeInTheDocument()
  // One way to get in touch: Barry's Fiverr page in a new tab, and no email or phone
  const contact = f.getByRole('link', { name: /Get in touch/ })
  expect(contact).toHaveAttribute('href', 'https://www.fiverr.com/s/50V0xVb')
  expect(contact).toHaveAttribute('target', '_blank')
  expect(contact).toHaveAttribute('rel', 'noopener noreferrer')
  expect(footer.textContent).not.toMatch(/@|\+91|mailto/)
  expect(footer.querySelector('a[href^="mailto:"], a[href^="tel:"]')).toBeNull()
  expect(footer.querySelector('.r5-outline')!.textContent!.trim()).toBe('LUMORA')
})

test('the hero is the card reader scene: no lamp, the four payment pieces, and the wordmark', async () => {
  await openDashboard()
  const hero = document.querySelector('.r5-hero')!
  expect(hero.querySelector('.r5-lamp, .r5-glow, .r5-c')).toBeNull()
  const scene = hero.querySelector('.hs-scene')!
  expect(scene).toHaveAttribute('aria-hidden', 'true')
  expect(scene.querySelector('.hs-reader')).not.toBeNull()
  for (const piece of ['.hs-today', '.hs-order', '.hs-receipt', '.hs-fx']) expect(scene.querySelector(piece)).not.toBeNull()
  expect(scene.querySelector('.hs-order')!.textContent).toContain('Order confirmed')
  expect(scene.querySelector('.hs-fx')!.textContent).toContain('₹')
  expect(screen.getByRole('heading', { name: 'Lumora' })).toBeInTheDocument()
  // No preview controls from the design file
  expect(hero.textContent).not.toMatch(/Play it again|Preview only/)
})

test('the dashboard keeps the minimal logo, the glass dock, the inversion copy and the coin loader', async () => {
  const user = await openDashboard()
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  expect(screen.queryByText(/Interactive preview with sample data/)).not.toBeInTheDocument()

  // Minimal logo: a flat ember tile, no gradients or glow
  const mark = screen.getByRole('link', { name: 'Dashboard overview' }).querySelector('svg')!
  expect(mark.querySelector('linearGradient, radialGradient')).toBeNull()
  expect(mark.querySelector('rect')).toHaveAttribute('fill', '#ff5a1f')

  // Phone menu: the glass dock with all five places
  const dock = screen.getByRole('navigation', { name: 'Dashboard, phone' })
  expect(within(dock).getAllByRole('link').map((a) => a.textContent)).toEqual(['Overview', 'Payments', 'Convert', 'Store'])

  // Overview amount: the ink copy plus the hidden copy used for the smart inversion
  await screen.findByText('Latest payments', undefined, { timeout: 6000 })
  const money = document.querySelector('.ov-money')!
  expect(money.querySelector('.ov-money-ink')).not.toBeNull()
  expect(money.querySelector('.ov-money-inv')).toHaveAttribute('aria-hidden', 'true')

  // Refresh shows Lumora's own coin while it works
  await user.click(screen.getByRole('button', { name: 'Refresh payments' }))
  expect(screen.getByRole('status', { name: 'Refreshing payments' }).querySelector('.coin')).not.toBeNull()
}, 20000)

test('each page opens at the top, Convert has one title, and the period switches are round pills', async () => {
  const user = await openDashboard()
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  await screen.findByText('Latest payments', undefined, { timeout: 6000 })
  scrolls.length = 0
  await user.click(screen.getAllByRole('link', { name: 'Convert' })[0])
  await screen.findByLabelText('Amount in US dollar', undefined, { timeout: 6000 })
  expect(scrolls).toContain(0)
  expect(screen.getAllByRole('heading', { name: 'Convert' })).toHaveLength(1)

  await user.click(screen.getAllByRole('link', { name: 'Payments' })[0])
  const period = await screen.findByRole('radiogroup', { name: 'Period' }, { timeout: 6000 })
  expect(period).toHaveClass('ov-seg')
  expect(within(period).getAllByRole('radio').map((b) => b.getAttribute('aria-label'))).toEqual(['Today', '7 days', '30 days', 'All time'])
}, 20000)

test('Trends is gone: no menu item or badge, and the success rate stays on Overview', async () => {
  const user = await openDashboard()
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  await screen.findByText('Latest payments', undefined, { timeout: 6000 })
  expect(screen.queryByRole('link', { name: /Trends/ })).not.toBeInTheDocument()
  const quick = screen.getByRole('navigation', { name: 'Quick actions' })
  expect(within(quick).getAllByRole('link').map((a) => a.textContent)).toEqual(['Payments', 'Refund', 'Convert'])
  // The success rate the Trends page summed up still shows on Overview
  expect(screen.getByText('Success rate')).toBeInTheDocument()
}, 20000)
