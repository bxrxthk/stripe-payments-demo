import { render, screen } from '@testing-library/react'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

// The Fiverr link is gone for everyone, so the demo has nothing to hide for portfolio visitors.
// The portfolio's link still carries ?from=portfolio; it must open the demo as usual.
test('a link with ?from=portfolio opens the demo normally, with the sign-off and no contact link', async () => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  vi.stubEnv('VITE_ROUTER', 'browser')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = (() => {}) as never
  const { installMockApi } = await import('./preview/mockApi')
  installMockApi()
  window.history.pushState({}, '', '/?from=portfolio')
  const { default: App } = await import('./App')
  render(<App />)
  expect(await screen.findByText('Made by Bharathkumar K', undefined, { timeout: 6000 })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Lumora' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Get in touch/ })).toBeNull()
  vi.unstubAllEnvs()
}, 15000)

test('no source file, style or doc mentions the Fiverr page any more', () => {
  const root = join(__dirname, '..', '..')
  const files: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (['node_modules', 'dist', 'dist-preview', '.git', 'target'].includes(name)) continue
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (/\.(tsx?|css|html|md|json|toml)$/.test(name) && !name.endsWith('.test.tsx')) files.push(full)
    }
  }
  walk(root)
  const hits = files.filter((f) => /fiverr|50V0xVb/i.test(readFileSync(f, 'utf8')))
  expect(hits).toEqual([])
})
