// Sample payment form for the static preview only. It never sends card data anywhere:
// the real app uses Stripe's Payment Element (see StripePaymentForm.tsx).
import { motion } from 'motion/react'
import { useReducedMotion } from '../../lib/motion'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { CardIcon, LockIcon, PhoneIcon, ShieldIcon, WalletIcon } from '../../components/Icons'
import { Modal } from '../../components/Modal'
import { Spinner } from '../../components/Spinner'
import { SuccessTick } from '../../components/motion/SuccessTick'
import { TrustRow } from '../../components/TrustRow'
import {
  cardNumberError,
  cvcError,
  detectBrand,
  expiryError,
  formatCardNumber,
  formatExpiry,
  upiError,
  type CardBrand,
} from '../../lib/card'
import { formatMoney } from '../../lib/money'
import type { CheckoutResponse } from '../../lib/types'
import { previewConfirm } from '../../preview/mockApi'
import type { PayMethod, PayPreview } from './LiveCard'

type Method = PayMethod

const TEST_CARDS = [
  { number: '4242 4242 4242 4242', label: 'Succeeds' },
  { number: '4000 0025 0000 3155', label: 'Asks to authenticate' },
  { number: '4000 0000 0000 9995', label: 'Declined' },
]

export function PreviewPaymentForm({
  checkout,
  email,
  onPaid,
  onPreview,
}: {
  checkout: CheckoutResponse
  email: string
  onPaid: (id: string) => void
  /** Mirrors what is typed onto the live card beside the form. */
  onPreview?: (p: PayPreview) => void
}) {
  const [method, setMethod] = useState<Method>('card')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [authOpen, setAuthOpen] = useState(false)

  const [number, setNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const [name, setName] = useState('')
  const [upi, setUpi] = useState('')
  const upiRef = useRef<HTMLInputElement>(null)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [cvcFocus, setCvcFocus] = useState(false)
  const [done, setDone] = useState(false)
  const reduce = useReducedMotion()

  const digits = number.replace(/\D/g, '')
  const brand = detectBrand(digits)
  const errors = {
    number: cardNumberError(number),
    expiry: expiryError(expiry),
    cvc: cvcError(cvc, brand),
    name: name.trim() ? null : 'Enter the name on the card',
    upi: upiError(upi),
  }
  const show = (field: keyof typeof errors) => (touched[field] ? errors[field] : null)
  const amount = formatMoney(checkout.payment.amountTotal, checkout.payment.currency)
  const piId = checkout.payment.paymentIntentId!

  useEffect(() => {
    onPreview?.({ method, number, name, expiry, cvcLength: cvc.length, brand, flipped: cvcFocus, upi })
  }, [onPreview, method, number, name, expiry, cvc.length, brand, cvcFocus, upi])

  async function finish(details: Parameters<typeof previewConfirm>[1]) {
    setBusy(true)
    const result = await previewConfirm(piId, details)
    if (result.error) {
      setError(result.error)
      setBusy(false)
      return
    }
    // A short success beat on the button before the receipt opens.
    setDone(true)
    setTimeout(() => onPaid(piId), reduce ? 0 : 900)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (method === 'card') {
      setTouched({ number: true, expiry: true, cvc: true, name: true })
      if (errors.number || errors.expiry || errors.cvc || errors.name) return
      if (digits === '4000002500003155') {
        setAuthOpen(true)
        return
      }
      await finish({ method: 'card', number: digits, brand, name, email })
    } else if (method === 'upi') {
      setTouched({ upi: true })
      if (errors.upi) return
      await finish({ method: 'upi', upiId: upi, email })
    } else {
      await finish({ method: 'wallet', email })
    }
  }

  return (
    <form onSubmit={submit} className="pay-form" noValidate>
      <div className="method-tabs" role="tablist" aria-label="Payment method">
        <MethodTab id="card" current={method} onSelect={setMethod} icon={<CardIcon />} label="Card" />
        <MethodTab id="upi" current={method} onSelect={setMethod} icon={<PhoneIcon />} label="UPI" />
        <MethodTab id="wallet" current={method} onSelect={setMethod} icon={<WalletIcon />} label="Wallet" />
      </div>

      {method === 'card' && (
        <motion.div className="method-body" key="card" initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
          <label className="field">
            <span className="field-label">Card number</span>
            <div className={`input-wrap ${show('number') ? 'invalid' : ''}`}>
              <input
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="1234 1234 1234 1234"
                value={number}
                onChange={(e) => setNumber(formatCardNumber(e.target.value))}
                onBlur={() => setTouched((t) => ({ ...t, number: true }))}
                aria-invalid={!!show('number')}
              />
              <BrandMark brand={brand} />
            </div>
            {show('number') && <span className="field-error">{show('number')}</span>}
          </label>
          <div className="field-row">
            <label className="field">
              <span className="field-label">Expiry</span>
              <input
                className={show('expiry') ? 'invalid' : ''}
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM / YY"
                value={expiry}
                onChange={(e) =>
                  setExpiry((prev) =>
                    e.target.value.length < prev.length ? e.target.value.replace(/ \/ ?$/, '') : formatExpiry(e.target.value),
                  )
                }
                onBlur={() => setTouched((t) => ({ ...t, expiry: true }))}
                aria-invalid={!!show('expiry')}
              />
              {show('expiry') && <span className="field-error">{show('expiry')}</span>}
            </label>
            <label className="field">
              <span className="field-label">Security code</span>
              <input
                className={show('cvc') ? 'invalid' : ''}
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder={brand === 'amex' ? '4 digits' : 'CVC'}
                value={cvc}
                onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, brand === 'amex' ? 4 : 3))}
                onFocus={() => setCvcFocus(true)}
                onBlur={() => {
                  setCvcFocus(false)
                  setTouched((t) => ({ ...t, cvc: true }))
                }}
                aria-invalid={!!show('cvc')}
              />
              {show('cvc') && <span className="field-error">{show('cvc')}</span>}
            </label>
          </div>
          <label className="field">
            <span className="field-label">Name on card</span>
            <input
              className={show('name') ? 'invalid' : ''}
              autoComplete="cc-name"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, name: true }))}
              aria-invalid={!!show('name')}
            />
            {show('name') && <span className="field-error">{show('name')}</span>}
          </label>
          <div className="test-cards">
            <span>Try a test card:</span>
            {TEST_CARDS.map((c) => (
              <button
                key={c.number}
                type="button"
                className="test-card"
                onClick={() => {
                  setNumber(c.number)
                  setExpiry('12 / 30')
                  setCvc('123')
                  if (!name) setName('Test Customer')
                  setTouched({})
                  setError(null)
                }}
              >
                <code>•••• {c.number.slice(-4)}</code> {c.label}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {method === 'upi' && (
        <motion.div className="method-body" key="upi" initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
          <label className="field">
            <span className="field-label">UPI ID</span>
            <input
              ref={upiRef}
              className={show('upi') ? 'invalid' : ''}
              placeholder="name@bank"
              value={upi}
              onChange={(e) => setUpi(e.target.value.trim())}
              onBlur={() => setTouched((t) => ({ ...t, upi: true }))}
              aria-invalid={!!show('upi')}
            />
            {show('upi') ? (
              <span className="field-error">{show('upi')}</span>
            ) : (
              <span className="field-hint">You'll get a request in your UPI app to approve.</span>
            )}
          </label>
          <UpiHandles
            value={upi}
            onPick={(v, caret) => {
              setUpi(v)
              requestAnimationFrame(() => {
                upiRef.current?.focus()
                upiRef.current?.setSelectionRange(caret, caret)
              })
            }}
          />
        </motion.div>
      )}

      {method === 'wallet' && (
        <motion.div className="method-body wallet-body" key="wallet" initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
          <WalletIcon width={28} height={28} />
          <p>Pay with the wallet saved on this device. You'll confirm in the wallet window.</p>
        </motion.div>
      )}

      {error && (
        <p className="banner banner-danger" role="alert">
          {error}
        </p>
      )}

      <button
        className={`btn btn-primary btn-xl btn-block pay-btn ${busy ? 'is-busy' : ''} ${done ? 'is-done' : ''}`}
        disabled={busy}
        style={{ '--pay-ms': `${method === 'upi' ? 2200 : 1200}ms` } as CSSProperties}
      >
        <span className="pay-fill" aria-hidden="true" />
        {done ? (
          <>
            <SuccessTick disc={false} size={22} className="pay-tick" />
            Paid {amount}
          </>
        ) : busy ? (
          <>
            <Spinner label="Processing" />
            {method === 'upi' ? 'Waiting for approval in your UPI app…' : 'Processing…'}
          </>
        ) : (
          <>
            <LockIcon width={18} height={18} />
            {`Pay ${amount}`}
          </>
        )}
      </button>
      <TrustRow />

      {authOpen && (
        <Modal onClose={() => setAuthOpen(false)} labelledBy="auth-title" className="auth-modal">
          <div className="auth">
            <div className="auth-icon">
              <ShieldIcon width={26} height={26} />
            </div>
            <h2 id="auth-title">Confirm it's you</h2>
            <p>
              Your bank wants to check this {amount} payment to Lumora. In test mode you can approve or decline it.
            </p>
            <div className="auth-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setAuthOpen(false)
                  setError('We couldn’t confirm this payment with your bank. Try again or use another card.')
                }}
              >
                Decline
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setAuthOpen(false)
                  finish({ method: 'card', number: digits, brand, name, email })
                }}
              >
                Approve payment
              </button>
            </div>
          </div>
        </Modal>
      )}
    </form>
  )
}

function MethodTab({
  id,
  current,
  onSelect,
  icon,
  label,
}: {
  id: Method
  current: Method
  onSelect: (m: Method) => void
  icon: ReactNode
  label: string
}) {
  const active = id === current
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`method-tab ${active ? 'active' : ''}`}
      onClick={() => onSelect(id)}
    >
      {active && <motion.span layoutId="method-pill" className="method-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
      {icon}
      {label}
    </button>
  )
}

const BRAND_LABELS: Record<CardBrand, string> = {
  visa: 'VISA',
  mastercard: 'MC',
  amex: 'AMEX',
  discover: 'DISC',
  rupay: 'RUPAY',
  unknown: '',
}

function BrandMark({ brand }: { brand: CardBrand }) {
  if (brand === 'unknown') return <CardIcon className="input-icon" width={20} height={20} />
  return <span className={`brand-mark brand-${brand}`}>{BRAND_LABELS[brand]}</span>
}

// Common UPI handles, so a shopper can finish their ID in one tap.
const UPI_HANDLES = ['@okhdfcbank', '@okicici', '@oksbi', '@okaxis', '@ybl', '@paytm']

function UpiHandles({ value, onPick }: { value: string; onPick: (v: string, caret: number) => void }) {
  const at = value.indexOf('@')
  const user = at >= 0 ? value.slice(0, at) : value
  const typed = at >= 0 ? value.slice(at) : ''
  const list = typed && typed !== '@' ? UPI_HANDLES.filter((h) => h.startsWith(typed.toLowerCase())) : UPI_HANDLES
  if (list.length === 0) return null
  return (
    <div className="upi-handles" role="group" aria-label="Pick your bank's UPI handle">
      {list.map((h) => (
        <button
          type="button"
          key={h}
          className={typed === h ? 'is-on' : ''}
          aria-pressed={typed === h}
          onClick={() => onPick(`${user}${h}`, user.length)}
        >
          {h}
        </button>
      ))}
    </div>
  )
}
