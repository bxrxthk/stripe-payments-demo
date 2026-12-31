import { useLayoutEffect, useState, type RefObject } from 'react'
import { fitSize } from './amountInput'

let probe: HTMLSpanElement | null = null
/** The width the text would take at `size`, in the box's own font, measured off screen. */
function naturalWidth(el: HTMLElement, text: string, size: number) {
  if (!probe) {
    probe = document.createElement('span')
    probe.setAttribute('aria-hidden', 'true')
    Object.assign(probe.style, { position: 'absolute', left: '-9999px', top: '0', whiteSpace: 'pre', visibility: 'hidden' })
    document.body.appendChild(probe)
  }
  const cs = getComputedStyle(el)
  probe.style.font = cs.font
  probe.style.fontStretch = cs.fontStretch
  probe.style.letterSpacing = cs.letterSpacing
  probe.style.fontVariantNumeric = cs.fontVariantNumeric
  probe.style.fontSize = `${size}px`
  probe.textContent = text
  return probe.getBoundingClientRect().width
}

/**
 * Keeps a figure whole in its box: measures the text at the base size and sets the font size so it
 * fits, shrinking smoothly as digits are added. Below `min` it reports `long`, so the row can give
 * the figure its own line instead of cutting it.
 */
export function useFitText(box: RefObject<HTMLElement | null>, text: string, min: number) {
  const [fit, setFit] = useState<{ size?: number; long: boolean }>({ long: false })
  useLayoutEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const run = () => {
      const phone = window.matchMedia?.('(max-width: 760px)').matches ?? false
      const base = phone ? 30 : Math.min(40, Math.max(30, window.innerWidth * 0.034))
      const nat = naturalWidth(el, text || '0', base)
      // The room the figure has beside its coin and pill; if even the smallest size won't fit there,
      // it gets the row's full width on a line of its own (measured the same way in both layouts,
      // so it never flips back and forth).
      const row = el.closest('.cv-row') as HTMLElement | null
      const full = row?.clientWidth ?? el.clientWidth
      const others = row ? [...row.children].filter((c) => !c.contains(el)).reduce((w, c) => w + (c as HTMLElement).offsetWidth, 0) : 0
      const gaps = row ? (row.children.length - 1) * 12 : 0
      const narrow = row ? full - others - gaps : el.clientWidth
      let r = fitSize(base, min, narrow - 2, nat)
      if (r.long) r = { size: fitSize(base, min, full - 2, nat).size, long: true }
      setFit((f) => (f.size === r.size && f.long === r.long ? f : r))
    }
    run()
    const ro = new ResizeObserver(run)
    ro.observe((el.closest('.cv-row') as HTMLElement | null) ?? el)
    return () => ro.disconnect()
  }, [box, text, min])
  return fit
}
