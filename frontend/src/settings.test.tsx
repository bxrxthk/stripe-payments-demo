import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DEFAULTS, SETTINGS_KEY, loadSettings } from './lib/settings'

beforeAll(async () => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = (() => {}) as never
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
})

test('saved settings are read back, and anything unknown falls back to its default', () => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ palette: 'forest', glass: 'neon', currency: 'INR', period: 9 }))
  expect(loadSettings()).toEqual({ ...DEFAULTS, palette: 'forest', currency: 'INR' })
  localStorage.setItem(SETTINGS_KEY, 'not json')
  expect(loadSettings()).toEqual(DEFAULTS)
  localStorage.removeItem(SETTINGS_KEY)
})

test('Settings changes the palette, motion, currency and period at once, saves them, and resets', async () => {
  const { default: App } = await import('./App')
  const user = userEvent.setup()
  window.history.pushState({}, '', '/')
  render(<App />)
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  await screen.findByText('Latest payments', undefined, { timeout: 6000 })
  const root = document.documentElement
  expect(root.dataset.palette).toBe('ember')
  // Ember is the stylesheet as written: no palette colours are set at all
  expect(document.getElementById('lumora-palette')).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Settings' }))
  const sheet = screen.getByRole('dialog', { name: 'Settings' })
  const colour = within(sheet).getByRole('radiogroup', { name: 'Colour' })
  expect(within(colour).getAllByRole('radio').map((r) => r.textContent)).toEqual([
    'Ember Default',
    'Cobalt',
    'Forest',
    'Violet',
    'Rose',
    'Graphite',
  ])
  await user.click(within(colour).getByRole('radio', { name: /Forest/ }))
  expect(root.dataset.palette).toBe('forest')
  expect(document.getElementById('lumora-palette')?.textContent).toContain('--pc-ff5a1f:')

  await user.click(within(sheet).getByRole('radio', { name: 'Reduced' }))
  expect(root.dataset.motion).toBe('reduced')
  await user.click(within(sheet).getByRole('radio', { name: '₹ INR' }))
  await user.click(within(sheet).getByRole('radio', { name: '30 days' }))
  expect(within(sheet).getByText(/converted at the sample rates/)).toBeInTheDocument()

  const saved = JSON.parse(localStorage.getItem('lumora.settings.r5')!)
  expect(saved).toEqual({ palette: 'forest', glass: 'soft', motion: 'reduced', currency: 'INR', period: 30 })

  // Dashboard totals now read in rupees, with Indian grouping and a note that they're converted
  await user.click(within(sheet).getByRole('button', { name: 'Done' }))
  expect(screen.getByText(/Converted from USD at sample rates/)).toBeInTheDocument()
  expect(document.querySelector('.ov-money .sr-only')?.textContent).toMatch(/^₹\d{1,2}(,\d{2})*,\d{3}\.\d{2}$/)

  // Reset puts every choice back
  await user.click(screen.getByRole('button', { name: 'Settings' }))
  await user.click(within(screen.getByRole('dialog', { name: 'Settings' })).getByRole('button', { name: 'Reset to default' }))
  expect(root.dataset.palette).toBe('ember')
  expect(root.dataset.motion).toBeUndefined()
  expect(document.getElementById('lumora-palette')).toBeNull()
  expect(JSON.parse(localStorage.getItem('lumora.settings.r5')!)).toEqual(DEFAULTS)
}, 25000)
