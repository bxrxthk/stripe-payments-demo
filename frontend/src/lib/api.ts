import type { CheckoutResponse, Payment, Product, RefundReason } from './types'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new ApiError(body?.detail ?? `Request failed (${response.status})`, response.status, body?.code)
  }
  return response.json() as Promise<T>
}

export const api = {
  products: () => request<Product[]>('/api/products'),

  createPaymentIntent: (items: { productId: string; quantity: number }[], customerEmail?: string) =>
    request<CheckoutResponse>('/api/checkout/payment-intents', {
      method: 'POST',
      body: JSON.stringify({ items, customerEmail: customerEmail || undefined }),
    }),

  paymentByIntent: (paymentIntentId: string) =>
    request<Payment>(`/api/checkout/payment-intents/${encodeURIComponent(paymentIntentId)}`),

  payments: () => request<Payment[]>('/api/payments'),

  refund: (paymentId: string, amount: number | undefined, reason: RefundReason, idempotencyKey: string) =>
    request<Payment>(`/api/payments/${encodeURIComponent(paymentId)}/refunds`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ amount, reason }),
    }),
}
