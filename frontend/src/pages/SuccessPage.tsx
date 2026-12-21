import { useEffect, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckIcon, InfoIcon, XIcon } from '../components/Icons'
import { Spinner } from '../components/Spinner'
import { api, ApiError } from '../lib/api'
import { useCart } from '../lib/CartContext'
import { cardLabel, formatDate } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Payment } from '../lib/types'

const POLL_MS = 1500
const MAX_ATTEMPTS = 20

/**
 * The redirect back from Stripe does not prove payment on its own, so this page
 * waits until the webhook has marked the order as paid.
 */
export function SuccessPage() {
  const [params] = useSearchParams()
  const sessionId = params.get('session_id')
  const { dispatch } = useCart()
  const [payment, setPayment] = useState<Payment | null>(null)
  const [error, setError] = useState<string | null>(sessionId ? null : 'Missing checkout session')
  const [gaveUp, setGaveUp] = useState(false)

  useEffect(() => {
    if (!sessionId) return
    let attempts = 0
    let timer: ReturnType<typeof setTimeout>
    let cancelled = false

    const poll = async () => {
      try {
        const p = await api.checkoutSession(sessionId)
        if (cancelled) return
        setPayment(p)
        if (p.status === 'PENDING' && ++attempts < MAX_ATTEMPTS) {
          timer = setTimeout(poll, POLL_MS)
        } else if (p.status === 'PENDING') {
          setGaveUp(true)
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof ApiError ? e.message : 'Could not load your order')
      }
    }
    poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [sessionId])

  const paid = payment && payment.status !== 'PENDING' && payment.status !== 'FAILED' && payment.status !== 'EXPIRED'

  useEffect(() => {
    if (paid) dispatch({ type: 'clear' })
  }, [paid, dispatch])

  if (error) {
    return (
      <ResultCard tone="danger" icon={<XIcon />} title="We couldn't find that order" text={error}>
        <Link to="/" className="button button-primary">
          Back to store
        </Link>
      </ResultCard>
    )
  }

  if (!payment || (payment.status === 'PENDING' && !gaveUp)) {
    return (
      <ResultCard tone="neutral" icon={<Spinner />} title="Confirming your payment" text="Waiting for Stripe to confirm the payment. This usually takes a second or two.">
        {null}
      </ResultCard>
    )
  }

  if (payment.status === 'PENDING') {
    return (
      <ResultCard
        tone="neutral"
        icon={<InfoIcon />}
        title="Payment is still processing"
        text="Stripe hasn't confirmed this payment yet. If you're running locally, check that the Stripe CLI is forwarding webhooks."
      >
        <Link to="/dashboard" className="button button-outline">
          Open dashboard
        </Link>
      </ResultCard>
    )
  }

  if (!paid) {
    return (
      <ResultCard tone="danger" icon={<XIcon />} title="Payment failed" text={payment.failureMessage ?? 'The payment did not go through.'}>
        <Link to="/" className="button button-primary">
          Try again
        </Link>
      </ResultCard>
    )
  }

  const card = cardLabel(payment.cardBrand, payment.cardLast4)
  return (
    <ResultCard
      tone="success"
      icon={<CheckIcon />}
      title="Payment successful"
      text={`Thanks${payment.customerName ? `, ${payment.customerName.split(' ')[0]}` : ''}! Your order is confirmed${payment.customerEmail ? ` and a receipt is on its way to ${payment.customerEmail}` : ''}.`}
    >
      <div className="receipt">
        <ul>
          {payment.items.map((item) => (
            <li key={item.productId}>
              <span>
                {item.name} <span className="muted">× {item.quantity}</span>
              </span>
              <span>{formatMoney(item.unitAmount * item.quantity, payment.currency)}</span>
            </li>
          ))}
        </ul>
        <div className="receipt-total">
          <span>Total paid</span>
          <span>{formatMoney(payment.amountTotal, payment.currency)}</span>
        </div>
        <dl className="receipt-meta">
          {card && (
            <div>
              <dt>Paid with</dt>
              <dd className="mono">{card}</dd>
            </div>
          )}
          {payment.paidAt && (
            <div>
              <dt>Date</dt>
              <dd>{formatDate(payment.paidAt)}</dd>
            </div>
          )}
          <div>
            <dt>Order</dt>
            <dd className="mono">{payment.id}</dd>
          </div>
        </dl>
      </div>
      <div className="result-actions">
        <Link to="/" className="button button-outline">
          Continue shopping
        </Link>
        <Link to="/dashboard" className="button button-primary">
          View in dashboard
        </Link>
      </div>
    </ResultCard>
  )
}

export function ResultCard({
  tone,
  icon,
  title,
  text,
  children,
}: {
  tone: 'success' | 'danger' | 'neutral'
  icon: ReactNode
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <div className="result">
      <div className="result-card">
        <div className={`result-icon result-icon-${tone}`}>{icon}</div>
        <h1>{title}</h1>
        <p className="lede">{text}</p>
        {children}
      </div>
    </div>
  )
}
