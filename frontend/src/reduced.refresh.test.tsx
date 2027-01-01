import { render, screen } from '@testing-library/react'
import { SETTINGS_KEY, SettingsProvider } from './lib/settings'
import { useReducedMotion } from './lib/motion'

// With Motion set to Reduced, a refresh of the checkout used to leave it empty: the page drew its
// first frame with full motion (parts at opacity 0), then switched to reduced and dropped the
// animation halfway, so those parts stayed invisible.
test('a refresh of the checkout with Motion: Reduced shows the whole page at once', async () => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  vi.stubEnv('VITE_ROUTER', 'browser')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = (() => {}) as never
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ motion: 'reduced' }))
  localStorage.setItem('lumora.cart', JSON.stringify([{ productId: 'desk-lamp', quantity: 1 }]))
  delete document.documentElement.dataset.motion
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
  window.history.pushState({}, '', '/checkout')
  const { default: App } = await import('./App')
  render(<App />)
  // Set before anything rendered, not after
  expect(document.documentElement.dataset.motion).toBe('reduced')
  expect(await screen.findByText('Halo Desk Lamp', undefined, { timeout: 6000 })).toBeInTheDocument()
  const hidden = [...document.querySelectorAll<HTMLElement>('.co5 [style]')].filter((el) => el.style.opacity === '0')
  expect(hidden.map((el) => el.className)).toEqual([])
  vi.unstubAllEnvs()
  localStorage.clear()
}, 15000)

test('pages know about Motion: Reduced on their very first render', () => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ motion: 'reduced' }))
  delete document.documentElement.dataset.motion
  const seen: boolean[] = []
  function Probe() {
    seen.push(useReducedMotion())
    return null
  }
  render(
    <SettingsProvider>
      <Probe />
    </SettingsProvider>,
  )
  // The first render already has it: no frame drawn with full motion first
  expect(seen[0]).toBe(true)
  localStorage.clear()
})

test('the checkout keeps saying where its parts end up when motion is reduced', async () => {
  const { readFileSync } = await import('node:fs')
  const { join } = await import('node:path')
  const src = readFileSync(join(__dirname, 'pages', 'CheckoutPage.tsx'), 'utf8')
  expect(src).toMatch(/\? \{ initial: false as const, animate: \{ opacity: 1, y: 0 \} \}/)
  expect(src).not.toMatch(/reduce\s*\?\s*\{\}/)
})
