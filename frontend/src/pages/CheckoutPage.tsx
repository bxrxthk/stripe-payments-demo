import { motion } from 'motion/react'
import { useReducedMotion } from '../lib/motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, BagIcon } from '../components/Icons'
import { OrderSummary } from '../components/OrderSummary'
import { Spinner } from '../components/Spinner'
import { api, ApiError } from '../lib/api'
import { useCart } from '../lib/CartContext'
import { PREVIEW } from '../lib/env'
import { formatMoney } from '../lib/money'
import type { CheckoutResponse } from '../lib/types'
import { useProducts } from '../lib/useProducts'
import { EMPTY_PREVIEW, LiveCard, type PayPreview } from './checkout/LiveCard'
import { PreviewPaymentForm } from './checkout/PreviewPaymentForm'
import { StripePaymentForm } from './checkout/StripePaymentForm'

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Round 5 checkout: a split stage. On the left, a live card that fills in as you type
 * and the order as a ticket; on the right, three short steps and one Pay button.
 */
export function CheckoutPage() {
  const { lines } = useCart()
  const { products } = useProducts()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const [checkout, setCheckout] = useState<CheckoutResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [preview, setPreview] = useState<PayPreview>(EMPTY_PREVIEW)
  const started = useRef(false)
  const onPreview = useCallback((p: PayPreview) => setPreview(p), [])

  useEffect(() => {
    // One PaymentIntent per visit; the ref stops React's dev double-render from creating two.
    if (started.current || lines.length === 0) return
    started.current = true
    api
      .createPaymentIntent(lines.map((l) => ({ productId: l.productId, quantity: l.quantity })))
      .then(setCheckout)
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : 'Could not start checkout'))
  }, [lines])

  if (lines.length === 0 && !checkout) {
    return (
      <div className="container narrow center-page">
        <div className="empty-icon">
          <BagIcon width={26} height={26} />
        </div>
        <h1 className="title-md">Your bag is empty</h1>
        <p className="muted">Add something to your bag, then come back here to pay.</p>
        <Link to="/" className="btn btn-primary">
          Back to the shop
        </Link>
      </div>
    )
  }

  const onPaid = (paymentIntentId: string) =>
    navigate(`/checkout/complete?payment_intent=${encodeURIComponent(paymentIntentId)}`)

  const amount = checkout ? formatMoney(checkout.payment.amountTotal, checkout.payment.currency) : ''
  const step = EMAIL_OK.test(email) ? 2 : 1
  // With less motion the parts still say where they end up (shown), so they never stay invisible
  const rise = (i: number) =>
    reduce
      ? { initial: false as const, animate: { opacity: 1, y: 0 } }
      : {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          transition: { type: 'spring' as const, stiffness: 200, damping: 24, delay: 0.08 * i },
        }

  return (
    <div className="co5">
      <div className="container co5-grid">
        <aside className="co5-stage" aria-label="Order summary">
          <Link to="/" className="back-link">
            <ArrowLeftIcon width={16} height={16} /> Back to shop
          </Link>
          <motion.div {...rise(0)}>
            <LiveCard preview={preview} amount={amount || 'your total'} />
          </motion.div>
          <motion.div className="co5-ticket" {...rise(1)}>
            {checkout && products ? (
              <OrderSummary payment={checkout.payment} products={products} taxRateBps={checkout.taxRateBps} />
            ) : (
              <div className="summary is-loading" />
            )}
          </motion.div>
        </aside>

        <section className="co5-form" aria-labelledby="pay-title">
          <motion.div className="co5-head" {...rise(1)}>
            <h1 id="pay-title" className="co5-title">
              Pay Lumora
            </h1>
            {amount && <p className="co5-amount num">{amount}</p>}
          </motion.div>

          <motion.ol className="co5-steps" aria-label="Checkout steps" {...rise(2)}>
            {['Contact', 'Payment', 'Receipt'].map((label, i) => (
              <li key={label} className={i + 1 < step ? 'done' : i + 1 === step ? 'now' : ''}>
                <span className="co5-dot">{i + 1}</span>
                {label}
              </li>
            ))}
            <motion.span
              className="co5-steps-fill"
              aria-hidden="true"
              initial={false}
              animate={{ scaleX: step === 1 ? 0 : 0.5 }}
              transition={{ type: 'spring', stiffness: 140, damping: 20 }}
            />
          </motion.ol>

          {error && <p className="banner banner-danger">{error}</p>}

          <motion.div className="co5-block" {...rise(3)}>
            <h2>Contact</h2>
            <label className="field">
              <span className="field-label">Email for your receipt</span>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </label>
          </motion.div>

          <motion.div className="co5-block" {...rise(4)}>
            <h2>Payment</h2>
            {!checkout && !error && (
              <div className="pay-loading">
                <Spinner size={22} /> Preparing a secure payment…
              </div>
            )}
            {checkout &&
              (PREVIEW ? (
                <PreviewPaymentForm checkout={checkout} email={email} onPaid={onPaid} onPreview={onPreview} />
              ) : (
                <StripePaymentForm checkout={checkout} email={email} onPaid={onPaid} />
              ))}
          </motion.div>
        </section>
      </div>
    </div>
  )
}
