import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

// On a Cloudflare build, add cloudflare/_headers to the output: the same security headers as
// netlify.toml, and a year's caching for the hashed files in /assets (Cloudflare sets its own
// Cache-Control, so the file removes that first). Workers Builds sets WORKERS_CI=1 and Pages sets
// CF_PAGES=1. Other builds, such as Netlify's, which reads netlify.toml, don't get it.
function cloudflareHeaders(): Plugin {
  return {
    name: 'cloudflare-headers',
    apply: 'build',
    generateBundle() {
      if (process.env.WORKERS_CI !== '1' && process.env.CF_PAGES !== '1') return
      this.emitFile({ type: 'asset', fileName: '_headers', source: readFileSync(new URL('./cloudflare/_headers', import.meta.url), 'utf8') })
    },
  }
}

// Preload the two Geist files from index.html, so the first paint already has the font and
// the rupee sign, and nothing swaps in late.
function preloadGeist(): Plugin {
  let base = '/'
  return {
    name: 'preload-geist',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        if (!ctx.bundle) return []
        return Object.keys(ctx.bundle)
          .filter((f) => /geist-latin(-ext)?-[\w-]+\.woff2$/.test(f))
          .sort()
          .map((f) => ({
            tag: 'link',
            attrs: { rel: 'preload', href: base + f, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head-prepend' as const,
          }))
      },
    },
  }
}

// In development, /api calls go to the Spring Boot backend on port 8080.
export default defineConfig({
  plugins: [react(), preloadGeist(), cloudflareHeaders()],
  server: {
    port: 5173,
    proxy: {
      '/api': process.env.API_URL ?? 'http://localhost:8080',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    globals: true,
  },
})
