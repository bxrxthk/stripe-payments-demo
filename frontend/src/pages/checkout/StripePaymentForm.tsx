import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import type { Appearance } from '@stripe/stripe-js'
import { loadStripe } from '@stripe/stripe-js/pure'
import { useState, type FormEvent } from 'react'
import { LockIcon } from '../../components/Icons'
import { Spinner } from '../../components/Spinner'
import { TrustRow } from '../../components/TrustRow'
import { formatMoney } from '../../lib/money'
import { useTheme } from '../../lib/theme'
import type { CheckoutResponse } from '../../lib/types'
import geistLatin from '../../assets/fonts/geist-latin.woff2'

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined
const stripePromise = publishableKey ? loadStripe(publishableKey) : null

/** Stripe's form sits in its own frame, so it gets Geist from the same file the app uses. */
const GEIST = [400, 500, 600].map((weight) => ({
  family: 'Geist',
  src: `url(${new URL(geistLatin, document.baseURI).href})`,
  weight: String(weight),
}))

/** Stripe's Payment Element, styled to match the app. Card data goes from the browser straight to Stripe. */
function appearance(dark: boolean): Appearance {
  return {
    theme: dark ? 'night' : 'stripe',
    variables: {
      colorPrimary: dark ? '#7c93ff' : '#2747f5',
      colorBackground: dark ? '#141a26' : '#ffffff',
      colorText: dark ? '#eef1f7' : '#0b1220',
      colorDanger: dark ? '#ff7a72' : '#d4352b',
      fontFamily: 'Geist, system-ui, sans-serif',
      borderRadius: '12px',
      spacingUnit: '4px',
    },
    rules: {
      '.Input': { padding: '12px 14px', boxShadow: 'none' },
      '.Tab': { boxShadow: 'none' },
    },
  }
}

export function StripePaymentForm(props: { checkout: CheckoutResponse; email: string; onPaid: (id: string) => void }) {
  const { theme } = useTheme()
  if (!stripePromise) {
    return (
      <p className="banner banner-warning">
        Set VITE_STRIPE_PUBLISHABLE_KEY to your pk_test_ key to show the payment form.
      </p>
    )
  }
  return (
    <Elements
      key={theme}
      stripe={stripePromise}
      options={{ clientSecret: props.checkout.clientSecret, appearance: appearance(theme === 'dark'), fonts: GEIST }}
    >
      <Form {...props} />
    </Elements>
  )
}

function Form({ checkout, email, onPaid }: { checkout: CheckoutResponse; email: string; onPaid: (id: string) => void }) {
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!stripe || !elements) return
    setBusy(true)
    setError(null)
    const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout/complete`,
        receipt_email: email || undefined,
      },
      // Cards finish here; methods that need a bank page redirect to return_url instead.
      redirect: 'if_required',
    })
    if (stripeError) {
      setError(stripeError.message ?? 'The payment could not be completed')
      setBusy(false)
      return
    }
    onPaid(paymentIntent!.id)
  }

  return (
    <form onSubmit={submit} className="pay-form">
      <PaymentElement options={{ layout: 'tabs' }} />
      {error && <p className="banner banner-danger">{error}</p>}
      <button className="btn btn-primary btn-xl btn-block" disabled={!stripe || busy}>
        {busy ? <Spinner label="Processing" /> : <LockIcon width={18} height={18} />}
        {busy ? 'Processing…' : `Pay ${formatMoney(checkout.payment.amountTotal, checkout.payment.currency)}`}
      </button>
      <TrustRow />
    </form>
  )
}
