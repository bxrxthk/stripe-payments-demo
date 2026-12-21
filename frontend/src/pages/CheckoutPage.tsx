import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, BagIcon } from '../components/Icons'
import { OrderSummary } from '../components/OrderSummary'
import { Spinner } from '../components/Spinner'
import { api, ApiError } from '../lib/api'
import { useCart } from '../lib/CartContext'
import { PREVIEW } from '../lib/env'
import type { CheckoutResponse } from '../lib/types'
import { useProducts } from '../lib/useProducts'
import { PreviewPaymentForm } from './checkout/PreviewPaymentForm'
import { StripePaymentForm } from './checkout/StripePaymentForm'

export function CheckoutPage() {
  const { lines } = useCart()
  const { products } = useProducts()
  const navigate = useNavigate()
  const [checkout, setCheckout] = useState<CheckoutResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const started = useRef(false)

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

  return (
    <div className="container checkout">
      <Link to="/" className="back-link">
        <ArrowLeftIcon width={16} height={16} /> Back to shop
      </Link>

      <div className="checkout-grid">
        <section className="pay-panel" aria-labelledby="pay-title">
          <h1 id="pay-title" className="title-lg">
            Pay Lumora
          </h1>
          <p className="muted lead">Check your order, choose how to pay, and you're done.</p>

          {error && <p className="banner banner-danger">{error}</p>}

          <div className="step">
            <div className="step-head">
              <span className="step-num">1</span>
              <h2>Contact</h2>
            </div>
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
          </div>

          <div className="step">
            <div className="step-head">
              <span className="step-num">2</span>
              <h2>Payment</h2>
            </div>
            {!checkout && !error && (
              <div className="pay-loading">
                <Spinner /> Preparing a secure payment…
              </div>
            )}
            {checkout &&
              (PREVIEW ? (
                <PreviewPaymentForm checkout={checkout} email={email} onPaid={onPaid} />
              ) : (
                <StripePaymentForm checkout={checkout} email={email} onPaid={onPaid} />
              ))}
          </div>
        </section>

        <aside className="summary-panel" aria-label="Order summary">
          {checkout && products ? (
            <OrderSummary payment={checkout.payment} products={products} taxRateBps={checkout.taxRateBps} />
          ) : (
            <div className="summary is-loading" />
          )}
        </aside>
      </div>
    </div>
  )
}
