import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useReducedMotion } from '../../lib/motion'
import type { PointerEvent } from 'react'
import type { CardBrand } from '../../lib/card'
import { CardMark } from '../../components/CardMark'

export type PayMethod = 'card' | 'upi' | 'wallet'

/** What the payment form is showing right now, mirrored onto the live card. Never sent anywhere. */
export interface PayPreview {
  method: PayMethod
  number: string
  name: string
  expiry: string
  cvcLength: number
  brand: CardBrand
  flipped: boolean
  upi: string
}

export const EMPTY_PREVIEW: PayPreview = {
  method: 'card',
  number: '',
  name: '',
  expiry: '',
  cvcLength: 0,
  brand: 'unknown',
  flipped: false,
  upi: '',
}


/** Card number with the digits typed so far and dots for the rest, in groups of four. */
function maskedNumber(value: string, brand: CardBrand) {
  const digits = value.replace(/\D/g, '')
  const length = brand === 'amex' ? 15 : 16
  const groups = brand === 'amex' ? [4, 6, 5] : [4, 4, 4, 4]
  const chars = Array.from({ length }, (_, i) => digits[i] ?? '•')
  const out: string[] = []
  let at = 0
  for (const g of groups) {
    out.push(chars.slice(at, at + g).join(''))
    at += g
  }
  return out
}

/**
 * A 3D payment card that fills in as you type, tilts toward the pointer
 * and flips to its back while you enter the security code.
 */
export function LiveCard({ preview, amount }: { preview: PayPreview; amount: string }) {
  const reduce = useReducedMotion()
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const sx = useSpring(px, { stiffness: 160, damping: 18 })
  const sy = useSpring(py, { stiffness: 160, damping: 18 })
  const rotateY = useTransform(sx, [-1, 1], [-14, 14])
  const rotateX = useTransform(sy, [-1, 1], [10, -10])
  const glareX = useTransform(sx, [-1, 1], ['20%', '80%'])

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    px.set(((e.clientX - r.left) / r.width) * 2 - 1)
    py.set(((e.clientY - r.top) / r.height) * 2 - 1)
  }
  const onLeave = () => {
    px.set(0)
    py.set(0)
  }

  const groups = maskedNumber(preview.number, preview.brand)

  return (
    <div className="lc-stage" onPointerMove={onMove} onPointerLeave={onLeave} aria-hidden="true">
      <div className="lc-glow" />
      <motion.div className="lc-tilt" style={{ rotateX, rotateY }}>
        <AnimatePresence mode="wait" initial={false}>
          {preview.method === 'card' && (
            <motion.div
              key="card"
              className="lc-flip"
              initial={{ rotateY: -90, opacity: 0 }}
              animate={{ rotateY: preview.flipped ? 180 : 0, opacity: 1 }}
              exit={{ rotateY: 90, opacity: 0 }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 16 }}
            >
              <div className="lc-face lc-front">
                <motion.span className="lc-glare" style={{ left: glareX }} />
                <div className="lc-top">
                  <span className="lc-logo">
                    <i /> Lumora
                  </span>
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={preview.brand}
                      className="lc-brand"
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -10, opacity: 0 }}
                    >
                      {preview.brand === 'unknown' ? 'Test card' : <CardMark brand={preview.brand} size={preview.brand === 'visa' ? 34 : 30} />}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="lc-chip">
                  <svg viewBox="0 0 48 36" aria-hidden="true">
                    <path d="M0 12h14M0 24h14M34 12h14M34 24h14M14 6c0-2 2-3 3-3h14c1 0 3 1 3 3v24c0 2-2 3-3 3H17c-1 0-3-1-3-3Z M24 3v8M24 25v8M14 18h20" />
                  </svg>
                </span>
                <div className="lc-number">
                  {groups.map((g, i) => (
                    <span key={i}>{g}</span>
                  ))}
                </div>
                <div className="lc-bottom">
                  <span>
                    <small>Card holder</small>
                    {preview.name.trim() || 'Your name'}
                  </span>
                  <span>
                    <small>Expires</small>
                    {preview.expiry || 'MM / YY'}
                  </span>
                </div>
              </div>
              <div className="lc-face lc-back">
                <span className="lc-stripe" />
                <div className="lc-sign">
                  <span>{preview.name.trim() || 'Your name'}</span>
                  <b>{'•'.repeat(preview.cvcLength) || 'CVC'}</b>
                </div>
                <p>Security code is the last 3 digits on the back, 4 on the front for AMEX.</p>
              </div>
            </motion.div>
          )}
          {preview.method === 'upi' && (
            <motion.div
              key="upi"
              className="lc-face lc-alt"
              initial={{ rotateY: -90, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              exit={{ rotateY: 90, opacity: 0 }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 16 }}
            >
              <span className="lc-pill">UPI</span>
              <strong>{preview.upi || 'name@bank'}</strong>
              <p>You'll approve {amount} in your UPI app.</p>
              <span className="lc-pulse" />
            </motion.div>
          )}
          {preview.method === 'wallet' && (
            <motion.div
              key="wallet"
              className="lc-face lc-alt"
              initial={{ rotateY: -90, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              exit={{ rotateY: 90, opacity: 0 }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 16 }}
            >
              <span className="lc-pill">Wallet</span>
              <strong>Saved on this device</strong>
              <p>One tap to pay {amount}. You confirm in the wallet window.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
