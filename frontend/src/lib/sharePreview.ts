// What LinkedIn, WhatsApp, Slack and X show when someone shares a link to the demo. Their crawlers
// read only the HTML that is served and never run the app, so vite.config.ts writes these tags into
// index.html at build time. The site's address comes from SITE_URL in .env.preview (the hosted
// build), so a new address is one edit there. Without one, as in a local or Docker build, the
// picture and address tags are left out, because they must be full addresses.
export const SHARE = {
  title: 'Lumora · Stripe payments demo',
  description:
    'My own Stripe payments demo, built with Spring Boot and React: checkout, refunds and a payments dashboard. The live version runs on sample data.',
  image: '/og.jpg',
  imageWidth: 1200,
  imageHeight: 627,
  imageAlt: 'An orange Lumora test card resting on a card reader that shows $96.12 paid, beside the words Stripe checkout and refunds, built end to end.',
} as const

export type ShareTag = { tag: 'meta'; attrs: Record<string, string> }

const meta = (key: 'property' | 'name', id: string, content: string): ShareTag => ({ tag: 'meta', attrs: { [key]: id, content } })

export function shareTags(siteUrl: string | undefined): ShareTag[] {
  const site = (siteUrl ?? '').trim().replace(/\/+$/, '')
  if (site && !/^https:\/\/[^/\s]+$/.test(site)) throw new Error(`SITE_URL must be an https address with no path, got "${siteUrl}"`)
  const tags = [
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'Lumora'),
    meta('property', 'og:title', SHARE.title),
    meta('property', 'og:description', SHARE.description),
    meta('name', 'twitter:title', SHARE.title),
    meta('name', 'twitter:description', SHARE.description),
  ]
  if (!site) return [...tags, meta('name', 'twitter:card', 'summary')]
  const image = site + SHARE.image
  return [
    ...tags,
    meta('property', 'og:url', site + '/'),
    meta('property', 'og:image', image),
    meta('property', 'og:image:secure_url', image),
    meta('property', 'og:image:type', 'image/jpeg'),
    meta('property', 'og:image:width', String(SHARE.imageWidth)),
    meta('property', 'og:image:height', String(SHARE.imageHeight)),
    meta('property', 'og:image:alt', SHARE.imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', SHARE.imageAlt),
  ]
}
