import { useEffect, useRef, useState, type ReactNode } from 'react'

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * A number that counts from its last value to the new one, so figures move when filters change.
 * Screen readers get the final text at once; the moving digits are hidden from them.
 */
export function CountUp({
  value,
  format,
  duration = 900,
  render,
}: {
  value: number
  format: (n: number) => string
  duration?: number
  /** Optional layout for the moving text, for example smaller cents. */
  render?: (text: string) => ReactNode
}) {
  const [shown, setShown] = useState(value)
  const from = useRef(0)

  useEffect(() => {
    if (reduceMotion() || typeof requestAnimationFrame === 'undefined') {
      setShown(value)
      from.current = value
      return
    }
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(2, -10 * t)
      setShown(t >= 1 ? value : a + (value - a) * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
      else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      from.current = value
    }
  }, [value, duration])

  return (
    <span className="count-up">
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true">{render ? render(format(shown)) : format(shown)}</span>
    </span>
  )
}
