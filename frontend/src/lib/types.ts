export type PaymentStatus =
  | 'PENDING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'EXPIRED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'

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

export interface PaymentSummary {
  currency: string
  grossVolume: number
  refundedVolume: number
  netVolume: number
  succeededCount: number
  refundedCount: number
  failedCount: number
  pendingCount: number
  successRate: number
}

export interface CheckoutSession {
  paymentId: string
  sessionId: string
  url: string
}

export type RefundReason = 'requested_by_customer' | 'duplicate' | 'fraudulent'
