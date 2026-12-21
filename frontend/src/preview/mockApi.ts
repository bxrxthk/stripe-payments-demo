// Sample-data API used only by the static preview build (npm run build:preview).
// It answers the same /api routes as the Spring Boot backend, in memory.
import type { Payment, PaymentStatus, Product } from '../lib/types'

const products: Product[] = [
  { id: 'desk-lamp', name: 'Halo Desk Lamp', tagline: 'Warm, dimmable light', description: '', unitAmount: 8900, currency: 'usd', accent: 'amber' },
  { id: 'notebook-set', name: 'Grid Notebook Set', tagline: 'Three A5 notebooks', description: '', unitAmount: 2400, currency: 'usd', accent: 'sage' },
  { id: 'wireless-charger', name: 'Pebble Charger', tagline: '15W wireless pad', description: '', unitAmount: 3900, currency: 'usd', accent: 'slate' },
  { id: 'ceramic-mug', name: 'Studio Mug', tagline: 'Hand-glazed, 350 ml', description: '', unitAmount: 1800, currency: 'usd', accent: 'clay' },
  { id: 'desk-mat', name: 'Felt Desk Mat', tagline: 'Merino wool, 80 x 30 cm', description: '', unitAmount: 4500, currency: 'usd', accent: 'ocean' },
  { id: 'plant-pot', name: 'Terra Planter', tagline: 'Self-watering pot', description: '', unitAmount: 2900, currency: 'usd', accent: 'moss' },
]

let seq = 0
const sessions = new Map<string, string>()

function make(productId: string, qty: number, minutesAgo: number, status: PaymentStatus, who?: [string, string, string, string], refunded = 0): Payment {
  const p = products.find((x) => x.id === productId)!
  const total = p.unitAmount * qty
  const created = new Date(Date.now() - minutesAgo * 60_000).toISOString()
  const paid = status === 'SUCCEEDED' || status === 'REFUNDED' || status === 'PARTIALLY_REFUNDED'
  return {
    id: `pay_preview_${++seq}`,
    status,
    amountTotal: total,
    amountRefunded: refunded,
    refundableAmount: paid ? total - refunded : 0,
    currency: 'usd',
    customerName: who?.[0] ?? null,
    customerEmail: who?.[1] ?? null,
    cardBrand: who?.[2] ?? null,
    cardLast4: who?.[3] ?? null,
    failureMessage: status === 'FAILED' ? 'Your card was declined.' : null,
    paymentIntentId: paid ? `pi_preview_${seq}` : null,
    items: [{ productId, name: p.name, unitAmount: p.unitAmount, quantity: qty }],
    createdAt: created,
    paidAt: paid ? created : null,
  }
}

const payments: Payment[] = [
  make('desk-lamp', 1, 12, 'SUCCEEDED', ['Maya Chen', 'maya.chen@example.com', 'visa', '4242']),
  make('notebook-set', 2, 47, 'SUCCEEDED', ['Leo Martins', 'leo.martins@example.com', 'mastercard', '4444']),
  make('wireless-charger', 1, 120, 'FAILED', ['Ana Silva', 'ana.silva@example.com', 'visa', '9995']),
  make('desk-mat', 1, 300, 'REFUNDED', ['Sam Okafor', 'sam.okafor@example.com', 'amex', '8431'], 4500),
  make('ceramic-mug', 3, 540, 'PARTIALLY_REFUNDED', ['Priya Nair', 'priya.nair@example.com', 'visa', '4242'], 1800),
  make('plant-pot', 1, 1200, 'EXPIRED'),
  make('desk-lamp', 2, 1440, 'SUCCEEDED', ['Jonas Weber', 'jonas.weber@example.com', 'mastercard', '5100']),
  make('notebook-set', 1, 2880, 'SUCCEEDED', ['Elif Kaya', 'elif.kaya@example.com', 'visa', '0077']),
]

function summary() {
  let gross = 0, refunded = 0, ok = 0, refundedCount = 0, failed = 0, pending = 0
  for (const p of payments) {
    if (p.status === 'PENDING') pending++
    else if (p.status === 'FAILED' || p.status === 'EXPIRED') failed++
    else {
      ok++
      gross += p.amountTotal
      refunded += p.amountRefunded
      if (p.amountRefunded > 0) refundedCount++
    }
  }
  return {
    currency: 'usd', grossVolume: gross, refundedVolume: refunded, netVolume: gross - refunded,
    succeededCount: ok, refundedCount, failedCount: failed, pendingCount: pending,
    successRate: ok + failed ? ok / (ok + failed) : 0,
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

async function handle(url: URL, init?: RequestInit): Promise<Response> {
  const path = url.pathname
  const method = init?.method ?? 'GET'
  await new Promise((r) => setTimeout(r, 250))

  if (path === '/api/products') return json(products)
  if (path === '/api/payments/summary') return json(summary())
  if (path === '/api/payments' && method === 'GET') {
    const status = url.searchParams.get('status')
    return json([...payments].filter((p) => !status || p.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }
  if (path === '/api/checkout/sessions' && method === 'POST') {
    const body = JSON.parse(String(init?.body)) as { items: { productId: string; quantity: number }[]; customerEmail?: string }
    const items = body.items.map((i) => {
      const p = products.find((x) => x.id === i.productId)!
      return { productId: p.id, name: p.name, unitAmount: p.unitAmount, quantity: i.quantity }
    })
    const total = items.reduce((s, i) => s + i.unitAmount * i.quantity, 0)
    const payment: Payment = {
      id: `pay_preview_${++seq}`, status: 'PENDING', amountTotal: total, amountRefunded: 0, refundableAmount: 0,
      currency: 'usd', customerEmail: body.customerEmail ?? null, customerName: null, cardBrand: null, cardLast4: null,
      failureMessage: null, paymentIntentId: null, items, createdAt: new Date().toISOString(), paidAt: null,
    }
    payments.push(payment)
    const sessionId = `cs_preview_${seq}`
    sessions.set(sessionId, payment.id)
    // Pretend the customer paid with 4242 and the webhook arrives a moment later.
    setTimeout(() => {
      Object.assign(payment, {
        status: 'SUCCEEDED', refundableAmount: total, cardBrand: 'visa', cardLast4: '4242',
        customerName: 'Test Customer', customerEmail: payment.customerEmail ?? 'customer@example.com',
        paymentIntentId: `pi_preview_${seq}`, paidAt: new Date().toISOString(),
      })
    }, 2500)
    return json({ paymentId: payment.id, sessionId, url: `/checkout/success?session_id=${sessionId}` }, 201)
  }
  const sessionMatch = path.match(/^\/api\/checkout\/sessions\/(.+)$/)
  if (sessionMatch) {
    const p = payments.find((x) => x.id === sessions.get(sessionMatch[1]))
    return p ? json(p) : json({ detail: 'Checkout session not found', code: 'not_found' }, 404)
  }
  const refundMatch = path.match(/^\/api\/payments\/([^/]+)\/refunds$/)
  if (refundMatch && method === 'POST') {
    const p = payments.find((x) => x.id === refundMatch[1])
    if (!p) return json({ detail: 'Payment not found', code: 'not_found' }, 404)
    const body = JSON.parse(String(init?.body ?? '{}')) as { amount?: number }
    const amount = body.amount ?? p.refundableAmount
    if (amount > p.refundableAmount) return json({ detail: 'Amount is more than what is left', code: 'amount_too_high' }, 400)
    p.amountRefunded += amount
    p.refundableAmount -= amount
    p.status = p.refundableAmount === 0 ? 'REFUNDED' : 'PARTIALLY_REFUNDED'
    return json(p)
  }
  return json({ detail: 'Not found', code: 'not_found' }, 404)
}

export function installMockApi() {
  const realFetch = window.fetch.bind(window)
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://preview.local')
    return url.pathname.startsWith('/api/') ? handle(url, init) : realFetch(input, init)
  }
}
