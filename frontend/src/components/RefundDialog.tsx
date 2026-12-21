import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, ApiError } from '../lib/api'
import { cardLabel } from '../lib/format'
import { formatMoney, parseMoneyInput } from '../lib/money'
import type { Payment, RefundReason } from '../lib/types'
import { InfoIcon, XIcon } from './Icons'
import { Spinner } from './Spinner'

interface Props {
  payment: Payment
  onClose: () => void
  onRefunded: (payment: Payment) => void
}

const REASONS: { value: RefundReason; label: string }[] = [
  { value: 'requested_by_customer', label: 'Requested by customer' },
  { value: 'duplicate', label: 'Duplicate payment' },
  { value: 'fraudulent', label: 'Fraudulent' },
]

export function RefundDialog({ payment, onClose, onRefunded }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<'full' | 'partial'>('full')
  const [amountText, setAmountText] = useState('')
  const [reason, setReason] = useState<RefundReason>('requested_by_customer')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // One key per dialog: if the request is retried, Stripe won't refund twice.
  const [idempotencyKey] = useState(() => crypto.randomUUID())

  const isSample = payment.paymentIntentId?.startsWith('pi_demo_') ?? false
  const max = payment.refundableAmount
  const partialAmount = parseMoneyInput(amountText, payment.currency)
  const amount = mode === 'full' ? max : partialAmount
  const amountError =
    mode === 'partial' && amountText !== ''
      ? partialAmount === null
        ? 'Enter a valid amount'
        : partialAmount > max
          ? `You can refund up to ${formatMoney(max, payment.currency)}`
          : null
      : null
  const canSubmit = !isSample && !submitting && amount !== null && amount > 0 && amount <= max

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal?.()
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!canSubmit || amount === null) return
    setSubmitting(true)
    setError(null)
    try {
      const updated = await api.refund(payment.id, mode === 'full' ? undefined : amount, reason, idempotencyKey)
      onRefunded(updated)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong')
      setSubmitting(false)
    }
  }

  const card = cardLabel(payment.cardBrand, payment.cardLast4)

  return (
    <dialog ref={dialogRef} className="dialog" onCancel={onClose} aria-labelledby="refund-title">
      <form onSubmit={submit}>
        <div className="dialog-header">
          <h2 id="refund-title">Refund payment</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <XIcon />
          </button>
        </div>

        <div className="dialog-body">
          <div className="refund-summary">
            <div>
              <div className="muted small">{payment.customerName ?? 'Customer'}</div>
              <div className="strong">{formatMoney(payment.amountTotal, payment.currency)}</div>
            </div>
            {card && <div className="muted small mono">{card}</div>}
          </div>

          <fieldset className="segmented" aria-label="Refund amount">
            <label className={mode === 'full' ? 'active' : ''}>
              <input type="radio" name="mode" value="full" checked={mode === 'full'} onChange={() => setMode('full')} />
              Full · {formatMoney(max, payment.currency)}
            </label>
            <label className={mode === 'partial' ? 'active' : ''}>
              <input
                type="radio"
                name="mode"
                value="partial"
                checked={mode === 'partial'}
                onChange={() => setMode('partial')}
              />
              Partial
            </label>
          </fieldset>

          {mode === 'partial' && (
            <label className="field">
              <span className="field-label">Amount</span>
              <div className={`money-input ${amountError ? 'invalid' : ''}`}>
                <span className="prefix">$</span>
                <input
                  inputMode="decimal"
                  autoFocus
                  placeholder="0.00"
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  aria-invalid={amountError ? true : undefined}
                />
              </div>
              {amountError && <span className="field-error">{amountError}</span>}
            </label>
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
            <p className="notice">
              <InfoIcon />
              This is a sample record. Refunds go through Stripe for payments you make in test mode.
            </p>
          ) : (
            <p className="muted small">
              Refunds take 5 to 10 days to reach the customer's statement. In test mode they complete instantly.
            </p>
          )}
          {error && <p className="alert">{error}</p>}
        </div>

        <div className="dialog-footer">
          <button type="button" className="button button-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-primary" disabled={!canSubmit}>
            {submitting ? <Spinner label="Refunding" /> : null}
            Refund {amount ? formatMoney(amount, payment.currency) : ''}
          </button>
        </div>
      </form>
    </dialog>
  )
}
