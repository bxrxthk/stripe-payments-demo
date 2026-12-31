import type { CSSProperties } from 'react'
import type { Payment, PaymentStatus } from '../../lib/types'
import { STATUS_LABELS, STATUS_TONES } from '../StatusBadge'

const ORDER: PaymentStatus[] = ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED', 'FAILED', 'CANCELED', 'PENDING']

/** How payments ended, as labelled bars, so status never depends on colour alone. */
export function StatusBreakdown({ payments, onSelect }: { payments: Payment[]; onSelect: (s: PaymentStatus) => void }) {
  const total = payments.length || 1
  const counts = ORDER.map((s) => ({ status: s, count: payments.filter((p) => p.status === s).length })).filter(
    (r) => r.count > 0,
  )
  if (counts.length === 0) return <p className="muted small">No payments in this period.</p>
  return (
    <ul className="breakdown-bars">
      {counts.map(({ status, count }, i) => (
        <li key={status} style={{ '--row': i } as CSSProperties}>
          <button onClick={() => onSelect(status)} aria-label={`${STATUS_LABELS[status]}: ${count} payments. Show them`}>
            <span className="bar-label">
              <span className={`dot dot-${STATUS_TONES[status]}`} />
              {STATUS_LABELS[status]}
            </span>
            <span className="bar-value num">
              {count} <span className="muted">({Math.round((count / total) * 100)}%)</span>
            </span>
            <span className="bar-track">
              <span className={`bar-fill fill-${STATUS_TONES[status]}`} style={{ width: `${(count / total) * 100}%` }} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
