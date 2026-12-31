import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

// Visitors from Barry's portfolio site (?from=portfolio) don't see the Fiverr contact button,
// for the whole visit; a plain visit does.
beforeEach(() => {
  vi.resetModules()
  window.sessionStorage.clear()
  window.history.replaceState({}, '', '/')
})

async function footerAt(search: string) {
  window.history.replaceState({}, '', `/${search}`)
  const { ShopFooter } = await import('./components/ShopFooter')
  render(
    <MemoryRouter>
      <ShopFooter />
    </MemoryRouter>,
  )
}

test('a plain visit shows Get in touch', async () => {
  await footerAt('')
  expect(screen.getByRole('link', { name: /Get in touch/ })).toHaveAttribute('href', 'https://www.fiverr.com/s/50V0xVb')
})

test('from the portfolio: no Get in touch, no Fiverr anywhere, the name stays', async () => {
  await footerAt('?from=portfolio')
  expect(screen.queryByRole('link', { name: /Get in touch/ })).toBeNull()
  expect(screen.getByText('Made by Bharathkumar K')).toBeInTheDocument()
  expect(document.body.innerHTML).not.toMatch(/fiverr|freelanc/i)
  expect(document.querySelector('.sf-made')).toHaveClass('is-plain')
})

test('the choice lasts for the visit: other pages and a refresh, without the parameter', async () => {
  const { readVisitSource } = await import('./lib/visit')
  expect(readVisitSource('?from=portfolio')).toBe('portfolio')
  expect(readVisitSource('')).toBe('portfolio')
  expect(readVisitSource('?page=2')).toBe('portfolio')
  window.sessionStorage.clear()
  expect(readVisitSource('')).toBeNull()
  expect(readVisitSource('?from=elsewhere')).toBeNull()
})

test('it is read before the first render, so the button never shows and then hides', async () => {
  window.sessionStorage.setItem('lumora.from', 'portfolio')
  await footerAt('')
  // Hidden on the very first render, not removed by an effect afterwards
  expect(screen.queryByRole('link', { name: /Get in touch/ })).toBeNull()
  const src = readFileSync(join(__dirname, 'components', 'ShopFooter.tsx'), 'utf8')
  expect(src).not.toMatch(/useEffect\([^)]*FROM_PORTFOLIO/)
})
