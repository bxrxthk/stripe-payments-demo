import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The hosted demo uses real addresses, so /dashboard opens the dashboard on a refresh or a shared
// link; the claude.ai preview keeps its in-memory router. Plus the hero fixes from the live site.
const root = join(__dirname, '..', '..')
const css = readFileSync(join(__dirname, 'styles.css'), 'utf8')

test('Netlify serves index.html for every address and builds with real addresses at /', () => {
  const toml = readFileSync(join(root, 'netlify.toml'), 'utf8')
  expect(toml).toMatch(/\[\[redirects\]\]\s*from = "\/\*"\s*to = "\/index\.html"\s*status = 200/)
  expect(toml).toMatch(/command = "npm ci && npm run build:site"/)
  const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'))
  expect(pkg.scripts['build:site']).toMatch(/VITE_ROUTER=browser vite build --mode preview --base \/ /)
  expect(pkg.scripts['build:preview']).toMatch(/--base \.\//)
})

test('Cloudflare gets the same headers, added only on its own builds', () => {
  const headers = readFileSync(join(__dirname, '..', 'cloudflare', '_headers'), 'utf8')
  expect(headers).toMatch(/^\/\*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n/)
  expect(headers).toMatch(/\/assets\/\*\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable/)
  const vite = readFileSync(join(__dirname, '..', 'vite.config.ts'), 'utf8')
  expect(vite).toMatch(/process\.env\.WORKERS_CI !== '1' && process\.env\.CF_PAGES !== '1'/)
  expect(vite).toMatch(/fileName: '_headers'/)
})

test('with VITE_ROUTER=browser the demo opens the page in the address bar', async () => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  vi.stubEnv('VITE_ROUTER', 'browser')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = (() => {}) as never
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
  window.history.pushState({}, '', '/dashboard/payments')
  const { default: App } = await import('./App')
  render(<App />)
  expect(await screen.findByRole('heading', { name: /Payments/ }, { timeout: 6000 })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/dashboard/payments')
  vi.unstubAllEnvs()
}, 15000)

test('hero: LUMORA letters keep no indent, and the copy and scene line up with the header', () => {
  expect(css).toMatch(/\.r5-word \.char \{\s*display: inline-block;\s*text-indent: 0;/)
  expect(css).not.toMatch(/text-indent: -/)
  expect(css).toMatch(/\.r5-copy \{[^}]*left: max\(28px, calc\(\(100% - 1200px\) \/ 2 \+ 28px\)\)/)
  expect(css).toMatch(/\.hs-scene \{[^}]*right: max\(28px, calc\(\(100% - 1200px\) \/ 2 \+ 28px\)\)/)
  expect(css).toMatch(/\.container \{\s*width: 100%;\s*max-width: 1200px;\s*margin: 0 auto;\s*padding-inline: 28px;/)
})
