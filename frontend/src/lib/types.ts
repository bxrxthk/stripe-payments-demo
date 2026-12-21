export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'CANCELED' | 'PARTIALLY_REFUNDED' | 'REFUNDED'

export interface Product {
  id: string
  name: string
  tagline: string
  description: string
  unitAmount: number
  currency: string
  accent: string
}

export interface PaymentItem {
  productId: string
  name: string
  unitAmount: number
  quantity: number
}

export interface Payment {
  id: string
  status: PaymentStatus
  subtotal: number
  taxAmount: number
  amountTotal: number
  amountRefunded: number
  refundableAmount: number
  currency: string
  customerEmail: string | null
  customerName: string | null
  cardBrand: string | null
  cardLast4: string | null
  failureMessage: string | null
  paymentIntentId: string | null
  items: PaymentItem[]
  createdAt: string
  paidAt: string | null
}

export interface CheckoutResponse {
  clientSecret: string
  taxRateBps: number
  payment: Payment
}

export type RefundReason = 'requested_by_customer' | 'duplicate' | 'fraudulent'
