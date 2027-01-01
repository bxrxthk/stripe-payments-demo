// Sample-data API used only by the static preview build (npm run build:preview).
// It answers the same /api routes as the Spring Boot backend, in memory.
import { TAX_RATE_BPS, estimateTax } from '../lib/pricing'
import type { Payment, PaymentStatus, Product } from '../lib/types'

const products: Product[] = [
  { id: 'desk-lamp', name: 'Halo Desk Lamp', tagline: 'Warm, dimmable light', description: '', unitAmount: 8900, currency: 'usd', accent: 'amber' },
  { id: 'notebook-set', name: 'Grid Notebook Set', tagline: 'Three A5 notebooks', description: '', unitAmount: 2400, currency: 'usd', accent: 'sage' },
  { id: 'wireless-charger', name: 'Pebble Charger', tagline: '15W wireless pad', description: '', unitAmount: 3900, currency: 'usd', accent: 'slate' },
  { id: 'ceramic-mug', name: 'Studio Mug', tagline: 'Hand-glazed, 350 ml', description: '', unitAmount: 1800, currency: 'usd', accent: 'clay' },
  { id: 'desk-mat', name: 'Felt Desk Mat', tagline: 'Merino wool, 80 × 30 cm', description: '', unitAmount: 4500, currency: 'usd', accent: 'ocean' },
  { id: 'plant-pot', name: 'Terra Planter', tagline: 'Self-watering pot', description: '', unitAmount: 2900, currency: 'usd', accent: 'moss' },
]

const CUSTOMERS = [
  ['Maya Chen', 'maya.chen@example.com'], ['Leo Martins', 'leo.martins@example.com'],
  ['Ana Silva', 'ana.silva@example.com'], ['Sam Okafor', 'sam.okafor@example.com'],
  ['Priya Nair', 'priya.nair@example.com'], ['Jonas Weber', 'jonas.weber@example.com'],
  ['Elif Kaya', 'elif.kaya@example.com'], ['Noah Kim', 'noah.kim@example.com'],
  ['Lucia Romero', 'lucia.romero@example.com'], ['Arjun Mehta', 'arjun.mehta@example.com'],
  ['Chloe Dubois', 'chloe.dubois@example.com'], ['Omar Haddad', 'omar.haddad@example.com'],
]
const CARDS = [['visa', '4242'], ['mastercard', '4444'], ['amex', '8431'], ['visa', '1881'], ['mastercard', '5100']]

// Small deterministic random generator so the sample data is the same on every load.
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)]

let seq = 1000
const newId = (prefix: string) => `${prefix}_${(++seq).toString(36)}${Math.floor(rand() * 1e10).toString(36)}`

function makePayment(items: Payment['items'], createdAt: Date): Payment {
  const subtotal = items.reduce((s, i) => s + i.unitAmount * i.quantity, 0)
  const tax = estimateTax(subtotal)
  return {
    id: newId('pay'),
    status: 'PENDING',
    subtotal,
    taxAmount: tax,
    amountTotal: subtotal + tax,
    amountRefunded: 0,
    refundableAmount: 0,
    currency: 'usd',
    customerEmail: null,
    customerName: null,
    cardBrand: null,
    cardLast4: null,
    failureMessage: null,
    paymentIntentId: newId('pi'),
    items,
    createdAt: createdAt.toISOString(),
    paidAt: null,
  }
}

function setStatus(p: Payment, status: PaymentStatus) {
  p.status = status
  const paid = status === 'SUCCEEDED' || status === 'PARTIALLY_REFUNDED' || status === 'REFUNDED'
  p.refundableAmount = paid ? p.amountTotal - p.amountRefunded : 0
  if (paid && !p.paidAt) p.paidAt = new Date(new Date(p.createdAt).getTime() + 40_000).toISOString()
}

const payments: Payment[] = []
function seedData() {
  const now = Date.now()
  // The last two weeks first, so they stay exactly as before; then 47 quieter days before them, so
  // every Overview period (7, 14 or 30 days) has a whole earlier period to compare with.
  const days = [...Array.from({ length: 14 }, (_, i) => 13 - i), ...Array.from({ length: 47 }, (_, i) => 60 - i)]
  for (const day of days) {
    const perDay = day >= 14 ? 2 + Math.floor(rand() * 3) : 2 + Math.floor(rand() * 4) + (day < 5 ? 2 : 0)
    for (let n = 0; n < perDay; n++) {
      const at = new Date(Math.min(now - day * 86_400_000 - Math.floor(rand() * 600) * 60_000, now - (n + 1) * 7 * 60_000))
      const items: Payment['items'] = []
      const lines = 1 + Math.floor(rand() * 2)
      for (let l = 0; l < lines; l++) {
        const product = pick(products)
        if (!items.some((i) => i.productId === product.id)) {
          items.push({ productId: product.id, name: product.name, unitAmount: product.unitAmount, quantity: 1 + Math.floor(rand() * 2) })
        }
      }
      const p = makePayment(items, at)
      const [name, email] = pick(CUSTOMERS)
      const [brand, last4] = pick(CARDS)
      p.customerName = name
      p.customerEmail = email
      const roll = rand() * 100
      if (roll < 8) {
        p.cardBrand = brand
        p.cardLast4 = last4
        p.failureMessage = 'Your card was declined.'
        setStatus(p, 'FAILED')
      } else if (roll < 11) {
        setStatus(p, 'CANCELED')
      } else {
        p.cardBrand = brand
        p.cardLast4 = last4
        if (roll < 15) {
          p.amountRefunded = p.amountTotal
          setStatus(p, 'REFUNDED')
        } else if (roll < 19) {
          p.amountRefunded = Math.round(p.amountTotal / 3)
          setStatus(p, 'PARTIALLY_REFUNDED')
        } else {
          setStatus(p, 'SUCCEEDED')
        }
      }
      payments.push(p)
    }
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function handle(url: URL, init?: RequestInit): Promise<Response> {
  const path = url.pathname
  const method = init?.method ?? 'GET'
  await wait(220)

  if (path === '/api/products') return json(products)
  if (path === '/api/payments' && method === 'GET') {
    return json([...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }
  if (path === '/api/checkout/payment-intents' && method === 'POST') {
    const body = JSON.parse(String(init?.body)) as { items: { productId: string; quantity: number }[]; customerEmail?: string }
    const merged = new Map<string, number>()
    body.items.forEach((i) => merged.set(i.productId, (merged.get(i.productId) ?? 0) + i.quantity))
    const items = [...merged].map(([productId, quantity]) => {
      const p = products.find((x) => x.id === productId)!
      return { productId, name: p.name, unitAmount: p.unitAmount, quantity }
    })
    const payment = makePayment(items, new Date())
    payments.push(payment)
    return json({ clientSecret: `${payment.paymentIntentId}_secret_preview`, taxRateBps: TAX_RATE_BPS, payment }, 201)
  }
  const intentMatch = path.match(/^\/api\/checkout\/payment-intents\/(.+)$/)
  if (intentMatch) {
    const p = payments.find((x) => x.paymentIntentId === intentMatch[1])
    return p ? json(p) : json({ detail: 'Payment not found', code: 'not_found' }, 404)
  }
  const refundMatch = path.match(/^\/api\/payments\/([^/]+)\/refunds$/)
  if (refundMatch && method === 'POST') {
    const p = payments.find((x) => x.id === refundMatch[1])
    if (!p) return json({ detail: 'Payment not found', code: 'not_found' }, 404)
    const body = JSON.parse(String(init?.body ?? '{}')) as { amount?: number }
    const amount = body.amount ?? p.refundableAmount
    if (amount > p.refundableAmount) return json({ detail: 'That is more than what is left to refund', code: 'amount_too_high' }, 400)
    p.amountRefunded += amount
    setStatus(p, p.amountRefunded >= p.amountTotal ? 'REFUNDED' : 'PARTIALLY_REFUNDED')
    return json(p)
  }
  return json({ detail: 'Not found', code: 'not_found' }, 404)
}

type ConfirmDetails =
  | { method: 'card'; number: string; brand: string; name: string; email: string }
  | { method: 'upi'; upiId: string; email: string }
  | { method: 'wallet'; email: string }

/**
 * Stands in for Stripe in the preview: test card 9995 and 0002 decline, everything else succeeds.
 * The "webhook" lands a moment later, so the receipt page shows its confirming state.
 */
export async function previewConfirm(paymentIntentId: string, d: ConfirmDetails): Promise<{ error?: string }> {
  const p = payments.find((x) => x.paymentIntentId === paymentIntentId)
  if (!p) return { error: 'Payment not found' }
  await wait(d.method === 'upi' ? 2200 : 1200)
  p.customerEmail = d.email || 'customer@example.com'
  if (d.method === 'card') {
    if (d.number.endsWith('9995')) {
      p.failureMessage = 'Your card has insufficient funds.'
      setStatus(p, 'FAILED')
      return { error: 'Your card has insufficient funds. Try another card.' }
    }
    if (d.number.endsWith('0002')) {
      p.failureMessage = 'Your card was declined.'
      setStatus(p, 'FAILED')
      return { error: 'Your card was declined. Try another card.' }
    }
    p.customerName = d.name
    p.cardBrand = d.brand === 'unknown' ? null : d.brand
    p.cardLast4 = d.number.slice(-4)
  } else {
    p.customerName = 'Test Customer'
  }
  // Like a real retry after a decline: the payment is in flight until the "webhook" confirms it.
  p.failureMessage = null
  setStatus(p, 'PENDING')
  setTimeout(() => {
    p.failureMessage = null
    p.paidAt = new Date().toISOString()
    setStatus(p, 'SUCCEEDED')
  }, 1400)
  return {}
}

export function installMockApi() {
  seedData()
  const realFetch = window.fetch.bind(window)
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://preview.local')
    return url.pathname.startsWith('/api/') ? handle(url, init) : realFetch(input, init)
  }
}
