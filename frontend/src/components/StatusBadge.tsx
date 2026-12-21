import type { PaymentStatus } from '../lib/types'

const LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pending',
  SUCCEEDED: 'Succeeded',
  FAILED: 'Failed',
  EXPIRED: 'Expired',
  PARTIALLY_REFUNDED: 'Partial refund',
  REFUNDED: 'Refunded',
}

const TONES: Record<PaymentStatus, string> = {
  PENDING: 'neutral',
  SUCCEEDED: 'success',
  FAILED: 'danger',
  EXPIRED: 'neutral',
  PARTIALLY_REFUNDED: 'info',
  REFUNDED: 'info',
}

export function StatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`badge badge-${TONES[status]}`}>
      <span className="badge-dot" aria-hidden="true" />
      {LABELS[status]}
    </span>
  )
}
