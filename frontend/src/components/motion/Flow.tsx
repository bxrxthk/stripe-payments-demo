import { useLayoutEffect, useState, type CSSProperties } from 'react'
import { useReducedMotion } from '../../lib/motion'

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
const DIGITS = '0123456789'

interface Slot {
  /** Stable per place value, counted from the right, so a digit keeps its column as the value changes. */
  key: string
  char: string
  digit: number | null
  frac: boolean
}

/** The final text split into slots: one per digit, one per sign or separator. */
export function slotsFor(value: number, locale: string, format: Format): Slot[] {
  const parts = new Intl.NumberFormat(locale, format).formatToParts(value)
  const out: Slot[] = []
  for (const p of parts) {
    const frac = p.type === 'fraction' || p.type === 'decimal'
    for (const ch of p.value) out.push({ key: '', char: ch, digit: DIGITS.includes(ch) ? Number(ch) : null, frac })
  }
  // Key from the right: the units digit is always "d0", tens "d1", and so on.
  let d = 0
  let s = 0
  for (let i = out.length - 1; i >= 0; i--) out[i].key = out[i].digit === null ? `s${s++}-${out[i].char}` : `d${d++}`
  return out
}

const TURNS = 3
const STRIP = (TURNS + 1) * 10

/**
 * A figure whose digits spin like the reels of a slot machine. Each digit is a reel of 0 to 9
 * (four times over) behind a window exactly one line tall, so the digits above and below are
 * never seen once it lands. The final digit is laid out in place, invisible, which fixes the
 * width and the baseline from the first frame, so signs, commas and the decimal point never move.
 *
 * On a new value every reel first sits, unseen, on the digit it shows now, then spins three
 * full turns and eases onto its new digit. The reels stop one after another, left to right.
 * Nothing is swapped at the end: the reel simply stays where it landed.
 *
 * "direct" is for figures that change as you type, like the converter: one short roll, no turns.
 */
export function Roller({ value, locale, format, fromZero, mode = 'slot' }: { value: number; locale: string; format: Format; fromZero: boolean; mode?: 'slot' | 'direct' }) {
  const reduce = !!useReducedMotion()
  const slots = slotsFor(value, locale, format)
  // The value the reels show now. NaN means "show zeros" before the first spin.
  const [landed, setLanded] = useState(() => ({ value: fromZero && mode === 'slot' && !reduce ? Number.NaN : value, spun: false }))
  const pending = mode === 'slot' && !reduce && !Object.is(landed.value, value)
  // The soft fade at each reel's edge is only there while it spins; at rest the digit is plain.
  const [spinning, setSpinning] = useState(false)
  useLayoutEffect(() => {
    if (!landed.spun) return
    setSpinning(true)
    const t = window.setTimeout(() => setSpinning(false), 1500)
    return () => window.clearTimeout(t)
  }, [landed])
  useLayoutEffect(() => {
    if (mode !== 'slot') return
    if (Object.is(landed.value, value)) return
    if (reduce) {
      setLanded({ value, spun: false })
      return
    }
    // Two frames: the reels are painted on their old digits first, then they spin.
    let b = 0
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setLanded({ value, spun: true }))
    })
    return () => {
      cancelAnimationFrame(a)
      cancelAnimationFrame(b)
    }
  }, [value, landed.value, reduce, mode])

  const before = new Map<string, number>()
  if (pending && !Number.isNaN(landed.value)) for (const x of slotsFor(landed.value, locale, format)) if (x.digit !== null) before.set(x.key, x.digit)

  const digitCount = slots.filter((x) => x.digit !== null).length
  let n = 0
  return (
    <span className={`roll roll-${mode} ${pending ? 'is-set' : ''} ${spinning ? 'is-spinning' : ''} ${reduce ? 'is-still' : ''}`} aria-hidden="true">
      {slots.map((x) => {
        if (x.digit === null) {
          return (
            <span key={x.key} className={`roll-sym ${x.frac ? 'flow-frac' : ''}`}>
              {x.char}
            </span>
          )
        }
        const order = n++
        const row = mode === 'direct' ? 10 + x.digit : pending ? (before.get(x.key) ?? 0) : TURNS * 10 + x.digit
        // Left to right, each reel spins a little longer, so they stop one after another.
        const ms = Math.round(720 + (digitCount > 1 ? (order / (digitCount - 1)) * 560 : 0))
        const style = { '--row': row, '--spin': `${ms}ms` } as CSSProperties
        return (
          <span key={x.key} className={`roll-slot ${x.frac ? 'flow-frac' : ''}`}>
            <span className="roll-place">{x.char}</span>
            <span className="roll-strip" style={style}>
              {Array.from({ length: mode === 'direct' ? 20 : STRIP }, (_, i) => (
                <span key={i}>{i % 10}</span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}

/**
 * A figure that rolls to its new value: money in minor units (cents), counts, or a share
 * from 0 to 1. It rolls in on first show, rolls from the old value on a change, follows the
 * reduced-motion setting, and gives screen readers the final text only.
 */
/** How wide a figure is, in digit widths, so a long amount can shrink to fit its box (--u). */
export function rollUnits(slots: Slot[], cents: boolean) {
  let n = 0
  for (const s of slots) {
    const w = s.digit !== null ? 1 : s.char === '.' || s.char === ',' ? 0.42 : s.char === '%' ? 1.35 : /\s/.test(s.char) ? 0.4 : 1.02
    n += s.frac && cents ? w * 0.5 : w
  }
  return Math.max(1, Math.round(n * 100) / 100)
}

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
  const format = formatFor(kind, n, currency)
  const text = new Intl.NumberFormat(locale, format).format(n)
  return (
    <span className={`flow ${cents ? 'flow-cents' : ''}`} style={{ '--u': rollUnits(slotsFor(n, locale, format), cents) } as CSSProperties}>
      <span className="sr-only">{text}</span>
      {IN_TESTS ? <span aria-hidden="true">{text}</span> : <Roller value={n} locale={locale} format={format} fromZero={roll} />}
    </span>
  )
}

/** The same roll, for a figure that already has its own label, like the converter's result. */
export function RollNumber({ value, locale, format }: { value: number; locale: string; format: Format }) {
  if (IN_TESTS) return <span aria-hidden="true">{new Intl.NumberFormat(locale, format).format(value)}</span>
  return <Roller value={value} locale={locale} format={format} fromZero={false} mode="direct" />
}
