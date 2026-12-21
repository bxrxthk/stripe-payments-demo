import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertIcon, CopyIcon } from '../components/Icons'
import { Spinner } from '../components/Spinner'
import { api, ApiError } from '../lib/api'
import { useCart } from '../lib/CartContext'
import { cardLabel, formatLongDate } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Payment } from '../lib/types'

const POLL_MS = 1200
const MAX_ATTEMPTS = 25

/**
 * The browser coming back from payment does not prove the money arrived,
 * so this page waits until the signed webhook has marked the payment as paid.
 */
export function ReceiptPage() {
  const [params] = useSearchParams()
  const intentId = params.get('payment_intent')
  const { dispatch } = useCart()
  const [payment, setPayment] = useState<Payment | null>(null)
  const [error, setError] = useState<string | null>(intentId ? null : 'This link is missing a payment reference.')
  const [gaveUp, setGaveUp] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!intentId) return
    let attempts = 0
    let timer: ReturnType<typeof setTimeout>
    let cancelled = false
    const poll = async () => {
      try {
        const p = await api.paymentByIntent(intentId)
        if (cancelled) return
        setPayment(p)
        if (p.status === 'PENDING') {
          if (++attempts < MAX_ATTEMPTS) timer = setTimeout(poll, POLL_MS)
          else setGaveUp(true)
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof ApiError ? e.message : 'Could not load your payment')
      }
    }
    poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [intentId])

  const paid = payment && ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(payment.status)
  useEffect(() => {
    if (paid) dispatch({ type: 'clear' })
  }, [paid, dispatch])

  if (error || (payment && (payment.status === 'FAILED' || payment.status === 'CANCELED'))) {
    return (
      <div className="container narrow center-page">
        <div className="result-icon result-danger">
          <AlertIcon width={28} height={28} />
        </div>
        <h1 className="title-md">Payment didn't go through</h1>
        <p className="muted">{error ?? payment?.failureMessage ?? 'Nothing was charged.'}</p>
        <Link to="/checkout" className="btn btn-primary">
          Try again
        </Link>
      </div>
    )
  }

  if (!payment || (payment.status === 'PENDING' && !gaveUp)) {
    return (
      <div className="container narrow center-page">
        <div className="result-icon result-neutral">
          <Spinner size={28} />
        </div>
        <h1 className="title-md">Confirming your payment</h1>
        <p className="muted">We're waiting for the payment provider to confirm. This takes a second or two.</p>
      </div>
    )
  }

  if (payment.status === 'PENDING') {
    return (
      <div className="container narrow center-page">
        <div className="result-icon result-warning">
          <AlertIcon width={28} height={28} />
        </div>
        <h1 className="title-md">Still processing</h1>
        <p className="muted">
          The payment hasn't been confirmed yet. If you're running locally, check that the Stripe CLI is forwarding
          webhooks.
        </p>
        <Link to="/dashboard/payments" className="btn btn-secondary">
          Open payments
        </Link>
      </div>
    )
  }

  const card = cardLabel(payment.cardBrand, payment.cardLast4)
  const txnId = payment.paymentIntentId ?? payment.id

  return (
    <div className="container receipt-page">
      <div className="receipt-hero">
        <svg className="success-mark" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="30" />
          <path d="M19 33.5 28 42 45 23" />
        </svg>
        <h1 className="title-lg">Payment successful</h1>
        <p className="receipt-amount num">{formatMoney(payment.amountTotal, payment.currency)}</p>
        <p className="muted">
          {payment.customerEmail
            ? `A receipt is on its way to ${payment.customerEmail}.`
            : 'Thanks for your order. It ships in 2 working days.'}
        </p>
      </div>

      <div className="receipt-card">
        <dl className="receipt-meta">
          <div>
            <dt>Transaction ID</dt>
            <dd className="mono">
              {txnId}
              <button
                className="icon-btn icon-btn-sm"
                aria-label="Copy transaction ID"
                onClick={() => {
                  navigator.clipboard?.writeText(txnId).then(
                    () => setCopied(true),
                    () => {},
                  )
                }}
              >
                <CopyIcon width={14} height={14} />
              </button>
              {copied && <span className="copied">Copied</span>}
            </dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>{formatLongDate(payment.paidAt ?? payment.createdAt)}</dd>
          </div>
          <div>
            <dt>Paid with</dt>
            <dd>{card ?? 'UPI or wallet'}</dd>
          </div>
          <div>
            <dt>Paid to</dt>
            <dd>Lumora</dd>
          </div>
        </dl>

        <ul className="receipt-items">
          {payment.items.map((i) => (
            <li key={i.productId}>
              <span>
                {i.name} <span className="muted">× {i.quantity}</span>
              </span>
              <span className="num">{formatMoney(i.unitAmount * i.quantity, payment.currency)}</span>
            </li>
          ))}
        </ul>

        <dl className="breakdown">
          <div>
            <dt>Subtotal</dt>
            <dd>{formatMoney(payment.subtotal, payment.currency)}</dd>
          </div>
          <div>
            <dt>Shipping</dt>
            <dd className="free">Free</dd>
          </div>
          <div>
            <dt>Tax</dt>
            <dd>{formatMoney(payment.taxAmount, payment.currency)}</dd>
          </div>
          <div className="breakdown-total">
            <dt>Total paid</dt>
            <dd>{formatMoney(payment.amountTotal, payment.currency)}</dd>
          </div>
        </dl>
      </div>

      <div className="receipt-actions">
        <Link to="/" className="btn btn-secondary btn-lg">
          Continue shopping
        </Link>
        <Link to="/dashboard" className="btn btn-primary btn-lg">
          See it in the dashboard
        </Link>
      </div>
    </div>
  )
}
