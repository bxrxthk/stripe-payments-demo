import { useEffect, useState } from 'react'
import NumberFlow, { type Format } from '@number-flow/react'

type Kind = 'money' | 'count' | 'percent'

const formatFor = (kind: Kind, value: number, currency: string): Format => {
  if (kind === 'money') return { style: 'currency', currency }
  if (kind === 'percent') {
    const whole = value === 0 || value === 1
    return { style: 'percent', minimumFractionDigits: whole ? 0 : 1, maximumFractionDigits: whole ? 0 : 1 }
  }
  return { maximumFractionDigits: 0 }
}

/**
 * A figure whose digits roll to their new value with NumberFlow: money in minor units (cents),
 * counts, or a share from 0 to 1. It rolls in from zero on first show, follows the reduced-motion
 * setting, and gives screen readers the final text only.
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
  /** Roll in from zero when it first shows. */
  roll?: boolean
}) {
  const n = kind === 'money' ? Math.round(value) / 100 : kind === 'count' ? Math.round(value) : value
  const [shown, setShown] = useState(roll ? 0 : n)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(n))
    return () => cancelAnimationFrame(id)
  }, [n])
  const format = formatFor(kind, n, currency)
  return (
    <span className={`flow ${cents ? 'flow-cents' : ''}`}>
      <span className="sr-only">{new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions).format(n)}</span>
      <RollNumber value={shown} locale={locale} format={format} />
    </span>
  )
}

const IN_TESTS = import.meta.env.MODE === 'test'

/** NumberFlow itself, hidden from screen readers. In tests (no custom elements) it prints plain text. */
export function RollNumber({ value, locale, format }: { value: number; locale: string; format: Format }) {
  if (IN_TESTS) return <span aria-hidden="true">{new Intl.NumberFormat(locale, format as Intl.NumberFormatOptions).format(value)}</span>
  return <NumberFlow value={value} locales={locale} format={format} aria-hidden="true" willChange />
}
