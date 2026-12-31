import { motion, useReducedMotion } from 'motion/react'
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
  const reduce = useReducedMotion()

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
        <Link to="/dashboard" className="btn btn-secondary">
          Open payments
        </Link>
      </div>
    )
  }

  const card = cardLabel(payment.cardBrand, payment.cardLast4)
  const txnId = payment.paymentIntentId ?? payment.id

  return (
    <div className="container rc5">
      <motion.div
        className="rc5-badge"
        initial={reduce ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      >
        <span className="rc5-burst" aria-hidden="true" />
        <svg className="success-mark" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="30" />
          <path d="M19 33.5 28 42 45 23" />
        </svg>
      </motion.div>
      <motion.div
        className="rc5-head"
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, type: 'spring', stiffness: 200, damping: 22 }}
      >
        <h1 className="title-lg">Payment successful</h1>
        <p className="muted">
          {payment.customerEmail
            ? `A receipt is on its way to ${payment.customerEmail}.`
            : 'Thanks for your order. It ships in 2 working days.'}
        </p>
      </motion.div>

      {/* The receipt prints out of a slot: the paper slides down, then each line appears. */}
      <div className="rc5-printer">
        <span className="rc5-slot" aria-hidden="true" />
        <div className="rc5-clip">
          <motion.div
            className="rc5-paper"
            initial={reduce ? false : { y: '-100%' }}
            animate={{ y: 0 }}
            transition={{ delay: 0.45, duration: 1.1, ease: [0.3, 0.9, 0.3, 1] }}
          >
            <motion.div
              className="rc5-lines"
              initial={reduce ? false : 'hide'}
              animate="show"
              variants={{ show: { transition: { delayChildren: 0.9, staggerChildren: 0.07 } } }}
            >
              <motion.div className="rc5-brand" variants={LINE}>
                <span className="rc5-mark" /> Lumora
              </motion.div>
              <motion.p className="rc5-total num" variants={LINE}>
                {formatMoney(payment.amountTotal, payment.currency)}
              </motion.p>
              <motion.p className="rc5-sub" variants={LINE}>
                Paid {formatLongDate(payment.paidAt ?? payment.createdAt)}
              </motion.p>
              <motion.hr variants={LINE} />
              {payment.items.map((i) => (
                <motion.div className="rc5-row" key={i.productId} variants={LINE}>
                  <span>
                    {i.name} <span className="muted">× {i.quantity}</span>
                  </span>
                  <span className="num">{formatMoney(i.unitAmount * i.quantity, payment.currency)}</span>
                </motion.div>
              ))}
              <motion.hr variants={LINE} />
              <motion.div className="rc5-row" variants={LINE}>
                <span>Subtotal</span>
                <span className="num">{formatMoney(payment.subtotal, payment.currency)}</span>
              </motion.div>
              <motion.div className="rc5-row" variants={LINE}>
                <span>Shipping</span>
                <span className="free">Free</span>
              </motion.div>
              <motion.div className="rc5-row" variants={LINE}>
                <span>Tax</span>
                <span className="num">{formatMoney(payment.taxAmount, payment.currency)}</span>
              </motion.div>
              <motion.div className="rc5-row rc5-grand" variants={LINE}>
                <span>Total paid</span>
                <span className="num">{formatMoney(payment.amountTotal, payment.currency)}</span>
              </motion.div>
              <motion.hr variants={LINE} />
              <motion.div className="rc5-row" variants={LINE}>
                <span>Paid with</span>
                <span>{card ?? 'UPI or wallet'}</span>
              </motion.div>
              <motion.div className="rc5-row rc5-txn" variants={LINE}>
                <span>Transaction</span>
                <span className="rc5-id">
                  <code>{txnId}</code>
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
                </span>
              </motion.div>
              <motion.p className="rc5-thanks" variants={LINE}>
                Thank you for shopping with Lumora
              </motion.p>
            </motion.div>
          </motion.div>
        </div>
      </div>

      <motion.div
        className="receipt-actions"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.4 }}
      >
        <Link to="/" className="btn btn-secondary btn-lg">
          Continue shopping
        </Link>
        <Link to="/dashboard" className="btn btn-primary btn-lg">
          See it in the dashboard
        </Link>
      </motion.div>
    </div>
  )
}

const LINE = {
  hide: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
}
