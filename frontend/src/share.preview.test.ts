import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { SHARE, shareTags } from './lib/sharePreview'

// Link previews: LinkedIn said "We couldn't generate a preview for this link" because the served
// HTML had no Open Graph tags. Crawlers don't run the app, so the tags are written at build time.
const front = join(__dirname, '..')
const content = (tags: ReturnType<typeof shareTags>, id: string) =>
  tags.find((t) => t.attrs.property === id || t.attrs.name === id)?.attrs.content

test('with a site address, every preview tag LinkedIn and X need is there, with full addresses', () => {
  const tags = shareTags('https://demo.example.dev/')
  expect(content(tags, 'og:title')).toBe(SHARE.title)
  expect(content(tags, 'og:description')).toBe(SHARE.description)
  expect(content(tags, 'og:type')).toBe('website')
  expect(content(tags, 'og:url')).toBe('https://demo.example.dev/')
  expect(content(tags, 'og:image')).toBe('https://demo.example.dev/og.jpg')
  expect(content(tags, 'og:image:width')).toBe('1200')
  expect(content(tags, 'og:image:height')).toBe('627')
  expect(content(tags, 'og:image:alt')).toBe(SHARE.imageAlt)
  expect(content(tags, 'twitter:card')).toBe('summary_large_image')
  expect(content(tags, 'twitter:image')).toBe('https://demo.example.dev/og.jpg')
})

test('without a site address, no half-made picture or address tags', () => {
  const tags = shareTags(undefined)
  expect(content(tags, 'og:title')).toBe(SHARE.title)
  expect(content(tags, 'og:image')).toBeUndefined()
  expect(content(tags, 'og:url')).toBeUndefined()
  expect(content(tags, 'twitter:card')).toBe('summary')
  expect(() => shareTags('http://demo.example.dev')).toThrow()
  expect(() => shareTags('https://demo.example.dev/shop')).toThrow()
})

// (the gig page is kept out of every file by portfolio.link.test.tsx)
test('the wording is true and names no employer or email', () => {
  const all = Object.values(SHARE).join(' ')
  expect(SHARE.description).toMatch(/My own Stripe payments demo, built with Spring Boot and React/)
  expect(SHARE.description).toMatch(/sample data/)
  expect(all).not.toMatch(/freelanc|promantus|bene|@|gmail/i)
})

test('the address is set in one place, .env.preview', () => {
  const env = readFileSync(join(front, '.env.preview'), 'utf8')
  expect(env).toMatch(/^SITE_URL=https:\/\/[^/\s]+$/m)
  const site = env.match(/^SITE_URL=(.+)$/m)![1]
  const files = execSync(`git grep -l -F "${site}" -- . ":!*.test.*"`, { cwd: front, encoding: 'utf8' }).trim().split('\n')
  expect(files).toEqual(['.env.preview'])
})

test('the share picture is a 1200 x 627 JPEG small enough for every crawler', () => {
  const jpg = readFileSync(join(front, 'public', 'og.jpg'))
  expect(jpg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]))
  expect(jpg.length).toBeLessThan(300 * 1024)
  let i = 2
  while (i < jpg.length) {
    const marker = jpg[i + 1]
    const len = jpg.readUInt16BE(i + 2)
    if (marker >= 0xc0 && marker <= 0xc2) {
      expect([jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)]).toEqual([1200, 627])
      return
    }
    i += 2 + len
  }
  throw new Error('no frame header in og.jpg')
})

test('robots.txt is a real file that lets every crawler in', () => {
  expect(readFileSync(join(front, 'public', 'robots.txt'), 'utf8')).toBe('User-agent: *\nAllow: /\n')
})
