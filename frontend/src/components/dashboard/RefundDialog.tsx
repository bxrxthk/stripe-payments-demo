import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../../lib/api'
import { cardLabel } from '../../lib/format'
import { formatMoney, parseMoneyInput } from '../../lib/money'
import type { Payment, RefundReason } from '../../lib/types'
import { InfoIcon, XIcon } from '../Icons'
import { Modal } from '../Modal'
import { Spinner } from '../Spinner'

const REASONS: { value: RefundReason; label: string }[] = [
  { value: 'requested_by_customer', label: 'Requested by customer' },
  { value: 'duplicate', label: 'Duplicate payment' },
  { value: 'fraudulent', label: 'Fraudulent' },
]

export function RefundDialog({
  payment,
  onClose,
  onRefunded,
}: {
  payment: Payment
  onClose: () => void
  onRefunded: (p: Payment) => void
}) {
  const [mode, setMode] = useState<'full' | 'partial'>('full')
  const [amountText, setAmountText] = useState('')
  const [reason, setReason] = useState<RefundReason>('requested_by_customer')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // One key per dialog: if the request is retried, the payment provider won't refund twice.
  const [idempotencyKey] = useState(() => crypto.randomUUID())

  const isSample = payment.paymentIntentId?.startsWith('pi_demo_') ?? false
  const max = payment.refundableAmount
  const partial = parseMoneyInput(amountText, payment.currency)
  const amount = mode === 'full' ? max : partial
  const amountError =
    mode === 'partial' && amountText !== ''
      ? partial === null
        ? 'Enter a valid amount'
        : partial > max
          ? `You can refund up to ${formatMoney(max, payment.currency)}`
          : null
      : null
  const canSubmit = !isSample && !submitting && amount !== null && amount > 0 && amount <= max

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!canSubmit || amount === null) return
    setSubmitting(true)
    setError(null)
    try {
      onRefunded(await api.refund(payment.id, mode === 'full' ? undefined : amount, reason, idempotencyKey))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong')
      setSubmitting(false)
    }
  }

  const card = cardLabel(payment.cardBrand, payment.cardLast4)

  return (
    <Modal onClose={onClose} labelledBy="refund-title">
      <form onSubmit={submit}>
        <div className="modal-head">
          <h2 id="refund-title">Refund payment</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <XIcon width={18} height={18} />
          </button>
        </div>
        <div className="modal-body">
          <div className="refund-target">
            <div>
              <span className="muted small">{payment.customerName ?? payment.customerEmail ?? 'Customer'}</span>
              <strong className="num">{formatMoney(payment.amountTotal, payment.currency)}</strong>
            </div>
            {card && <span className="mono small muted">{card}</span>}
          </div>

          <div className="segmented" role="radiogroup" aria-label="Refund amount">
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'full'}
              className={mode === 'full' ? 'active' : ''}
              onClick={() => setMode('full')}
            >
              Full refund
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'partial'}
              className={mode === 'partial' ? 'active' : ''}
              onClick={() => setMode('partial')}
            >
              Partial
            </button>
          </div>

          {mode === 'partial' ? (
            <label className="field">
              <span className="field-label">Amount to refund</span>
              <div className={`input-wrap ${amountError ? 'invalid' : ''}`}>
                <span className="prefix">$</span>
                <input
                  inputMode="decimal"
                  autoFocus
                  placeholder="0.00"
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  aria-invalid={!!amountError}
                />
              </div>
              {amountError ? (
                <span className="field-error">{amountError}</span>
              ) : (
                <span className="field-hint">Up to {formatMoney(max, payment.currency)} can be refunded.</span>
              )}
            </label>
          ) : (
            <p className="refund-amount-line">
              <span>Refund amount</span>
              <strong className="num">{formatMoney(max, payment.currency)}</strong>
            </p>
          )}

          <label className="field">
            <span className="field-label">Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value as RefundReason)}>
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>

          {isSample ? (
            <p className="banner banner-info">
              <InfoIcon width={16} height={16} /> This is a sample record. Refunds work on payments you make in test
              mode.
            </p>
          ) : (
            <p className="muted small">
              The customer sees the refund in 5 to 10 working days. In test mode it completes straight away.
            </p>
          )}
          {error && <p className="banner banner-danger">{error}</p>}
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-danger" disabled={!canSubmit}>
            {submitting && <Spinner size={14} label="Refunding" />}
            Refund {amount ? formatMoney(amount, payment.currency) : ''}
          </button>
        </div>
      </form>
    </Modal>
  )
}
