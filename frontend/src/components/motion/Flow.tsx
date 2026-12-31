import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'

type Kind = 'money' | 'count' | 'percent'
export type Format = Intl.NumberFormatOptions

const formatFor = (kind: Kind, value: number, currency: string): Format => {
  if (kind === 'money') return { style: 'currency', currency }
  if (kind === 'percent') {
    const whole = value === 0 || value === 1
    return { style: 'percent', minimumFractionDigits: whole ? 0 : 1, maximumFractionDigits: whole ? 0 : 1 }
  }
  return { maximumFractionDigits: 0 }
}

const IN_TESTS = import.meta.env.MODE === 'test'
// Fast at the start, then a long, soft landing with no overshoot: it settles once, exactly on the value.
const easeOut = (p: number) => 1 - Math.pow(1 - p, 4)

/**
 * Counts a value from where it was to where it is: one smooth ease-out, one number drawn per
 * frame, and the exact value on the last frame. Nothing else runs behind it.
 */
function useCountTo(target: number, start: number) {
  const reduce = useReducedMotion()
  const still = reduce || IN_TESTS
  const [shown, setShown] = useState(still ? target : start)
  const now = useRef(still ? target : start)
  useEffect(() => {
    if (still) {
      now.current = target
      setShown(target)
      return
    }
    const from = now.current
    const delta = target - from
    if (delta === 0) return
    const ms = 700 + Math.min(500, Math.log10(Math.abs(delta) + 1) * 90)
    const t0 = performance.now()
    let id = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      const v = p < 1 ? from + delta * easeOut(p) : target
      now.current = v
      setShown(v)
      if (p < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [target, still])
  return shown
}

/** The figure as text, with the cents in their own span so they can be set smaller. */
function Parts({ value, locale, format }: { value: number; locale: string; format: Format }) {
  const parts = new Intl.NumberFormat(locale, format).formatToParts(value)
  return (
    <>
      {parts.map((x, i) =>
        x.type === 'fraction' || x.type === 'decimal' ? (
          <span key={i} className="flow-frac">
            {x.value}
          </span>
        ) : (
          x.value
        ),
      )}
    </>
  )
}

/**
 * A figure that counts to its new value: money in minor units (cents), counts, or a share
 * from 0 to 1. It counts up from zero on first show, follows the reduced-motion setting, and
 * gives screen readers the final text only. An invisible copy of the final figure holds the
 * width, so nothing around it moves while it counts.
 */
export function Flow({
  value,
  kind = 'money',
  currency = 'USD',
  locale = 'en-US',
  cents = false,
  roll = true,
}: {
  value: number
  kind?: Kind
  currency?: string
  locale?: string
  /** Set the cents smaller than the main figure. */
  cents?: boolean
  /** Count up from zero when it first shows. */
  roll?: boolean
}) {
  const n = kind === 'money' ? Math.round(value) / 100 : kind === 'count' ? Math.round(value) : value
  const shown = useCountTo(n, roll ? 0 : n)
  const format = formatFor(kind, n, currency)
  const shownValue = kind === 'count' ? Math.round(shown) : shown
  return (
    <span className={`flow ${cents ? 'flow-cents' : ''}`}>
      <span className="sr-only">{new Intl.NumberFormat(locale, format).format(n)}</span>
      <span className="flow-ghost" aria-hidden="true">
        <Parts value={n} locale={locale} format={format} />
      </span>
      <span className="flow-live" aria-hidden="true">
        <Parts value={shownValue} locale={locale} format={format} />
      </span>
    </span>
  )
}

/** The same count, for a figure that already has its own label, like the converter's result. */
export function RollNumber({ value, locale, format }: { value: number; locale: string; format: Format }) {
  const shown = useCountTo(value, value)
  return (
    <span className="flow-live" aria-hidden="true">
      {new Intl.NumberFormat(locale, format).format(shown)}
    </span>
  )
}
