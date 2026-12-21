import type { PaymentStatus } from '../lib/types'

export const STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Incomplete',
  SUCCEEDED: 'Succeeded',
  FAILED: 'Failed',
  CANCELED: 'Canceled',
  PARTIALLY_REFUNDED: 'Partial refund',
  REFUNDED: 'Refunded',
}

export const STATUS_TONES: Record<PaymentStatus, 'success' | 'danger' | 'neutral' | 'info' | 'warning'> = {
  PENDING: 'warning',
  SUCCEEDED: 'success',
  FAILED: 'danger',
  CANCELED: 'neutral',
  PARTIALLY_REFUNDED: 'info',
  REFUNDED: 'info',
}

export function StatusBadge({ status }: { status: PaymentStatus }) {
  return <span className={`chip chip-${STATUS_TONES[status]}`}>{STATUS_LABELS[status]}</span>
}
