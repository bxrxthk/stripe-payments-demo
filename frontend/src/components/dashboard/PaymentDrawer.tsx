import { useEffect } from 'react'
import { brandName, formatLongDate } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import type { Payment } from '../../lib/types'
import { UndoIcon, XIcon } from '../Icons'
import { StatusBadge } from '../StatusBadge'

/** Side panel with everything about one payment: what was bought, how it was paid, and what happened. */
export function PaymentDrawer({
  payment,
  onClose,
  onRefund,
}: {
  payment: Payment | null
  onClose: () => void
  onRefund: (p: Payment) => void
}) {
  useEffect(() => {
    if (!payment) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [payment, onClose])

  const p = payment
  return (
    <div className={`drawer-root ${p ? 'open' : ''}`} aria-hidden={!p}>
      <div className="drawer-scrim" onClick={onClose} />
      <aside className="drawer drawer-wide" role="dialog" aria-modal="true" aria-label="Payment details" inert={!p}>
        {p && (
          <>
            <div className="drawer-head">
              <div>
                <span className="muted small">Payment</span>
                <div className="detail-amount">
                  <span className="num">{formatMoney(p.amountTotal, p.currency)}</span>
                  <span className="currency">{p.currency.toUpperCase()}</span>
                  <StatusBadge status={p.status} />
                </div>
              </div>
              <button className="icon-btn" onClick={onClose} aria-label="Close">
                <XIcon width={18} height={18} />
              </button>
            </div>
            <div className="drawer-body">
              {p.refundableAmount > 0 && (
                <button className="btn btn-secondary btn-sm" onClick={() => onRefund(p)}>
                  <UndoIcon width={15} height={15} /> Refund
                </button>
              )}

              <section className="detail-section">
                <h3>Timeline</h3>
                <ol className="timeline">
                  <li>
                    <span className="tl-dot" />
                    <div>
                      <strong>Payment started</strong>
                      <span className="muted small">{formatLongDate(p.createdAt)}</span>
                    </div>
                  </li>
                  {p.status === 'FAILED' && (
                    <li className="tl-danger">
                      <span className="tl-dot" />
                      <div>
                        <strong>Payment failed</strong>
                        <span className="muted small">{p.failureMessage ?? 'Declined'}</span>
                      </div>
                    </li>
                  )}
                  {p.status === 'CANCELED' && (
                    <li>
                      <span className="tl-dot" />
                      <div>
                        <strong>Canceled before payment</strong>
                      </div>
                    </li>
                  )}
                  {p.paidAt && (
                    <li className="tl-success">
                      <span className="tl-dot" />
                      <div>
                        <strong>Payment succeeded</strong>
                        <span className="muted small">{formatLongDate(p.paidAt)}</span>
                      </div>
                    </li>
                  )}
                  {p.amountRefunded > 0 && (
                    <li className="tl-info">
                      <span className="tl-dot" />
                      <div>
                        <strong>Refunded {formatMoney(p.amountRefunded, p.currency)}</strong>
                        <span className="muted small">
                          {p.status === 'REFUNDED' ? 'Full refund' : 'Partial refund'}
                        </span>
                      </div>
                    </li>
                  )}
                </ol>
              </section>

              <section className="detail-section">
                <h3>Details</h3>
                <dl className="kv">
                  <div>
                    <dt>Customer</dt>
                    <dd>{p.customerName ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{p.customerEmail ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Payment method</dt>
                    <dd>{p.cardLast4 ? `${brandName(p.cardBrand)} •••• ${p.cardLast4}` : '—'}</dd>
                  </div>
                  <div>
                    <dt>Payment ID</dt>
                    <dd className="mono">{p.paymentIntentId ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Order</dt>
                    <dd className="mono">{p.id}</dd>
                  </div>
                </dl>
              </section>

              <section className="detail-section">
                <h3>Items</h3>
                <ul className="receipt-items">
                  {p.items.map((i) => (
                    <li key={i.productId}>
                      <span>
                        {i.name} <span className="muted">× {i.quantity}</span>
                      </span>
                      <span className="num">{formatMoney(i.unitAmount * i.quantity, p.currency)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="breakdown compact">
                  <div>
                    <dt>Subtotal</dt>
                    <dd>{formatMoney(p.subtotal, p.currency)}</dd>
                  </div>
                  <div>
                    <dt>Tax</dt>
                    <dd>{formatMoney(p.taxAmount, p.currency)}</dd>
                  </div>
                  {p.amountRefunded > 0 && (
                    <div>
                      <dt>Refunded</dt>
                      <dd>−{formatMoney(p.amountRefunded, p.currency)}</dd>
                    </div>
                  )}
                  <div className="breakdown-total">
                    <dt>Net</dt>
                    <dd>{formatMoney(p.amountTotal - p.amountRefunded, p.currency)}</dd>
                  </div>
                </dl>
              </section>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
