import type { PaymentStatus } from '../lib/types'

const LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Unfinished',
  SUCCEEDED: 'Paid',
  FAILED: 'Failed',
  CANCELED: 'Canceled',
  PARTIALLY_REFUNDED: 'Part refunded',
  REFUNDED: 'Refunded',
}

const TONE: Record<PaymentStatus, string> = {
  PENDING: 'muted',
  SUCCEEDED: 'ok',
  FAILED: 'bad',
  CANCELED: 'muted',
  PARTIALLY_REFUNDED: 'back',
  REFUNDED: 'back',
}

/** Status as a word with a small shape, so it reads without colour. */
export function StatusText({ status }: { status: PaymentStatus }) {
  return (
    <span className={`status status-${TONE[status]}`}>
      <Glyph status={status} />
      {LABELS[status]}
    </span>
  )
}

export const statusLabel = (s: PaymentStatus) => LABELS[s]

function Glyph({ status }: { status: PaymentStatus }) {
  const common = {
    width: 14,
    height: 14,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  switch (status) {
    case 'SUCCEEDED':
      return (
        <svg {...common}>
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      )
    case 'FAILED':
      return (
        <svg {...common}>
          <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
        </svg>
      )
    case 'REFUNDED':
    case 'PARTIALLY_REFUNDED':
      return (
        <svg {...common}>
          <path d="M6 4 3 7l3 3" />
          <path d="M3 7h6.5a3.5 3.5 0 0 1 0 7H8" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="5" strokeDasharray="2.5 2.5" />
        </svg>
      )
  }
}
