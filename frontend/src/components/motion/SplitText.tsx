import { useLayoutEffect, useRef } from 'react'
import Splitting from 'splitting'

/**
 * Text split into letters or words with Splitting, so CSS can reveal them one after another
 * (each piece gets --char-index or --word-index). The text itself stays the same for screen readers.
 */
export function SplitText({ text, by = 'chars', className = '' }: { text: string; by?: 'chars' | 'words'; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || el.dataset.split) return
    el.dataset.split = by
    Splitting({ target: el, by })
  }, [by])
  return (
    <span ref={ref} className={`split-text ${className}`}>
      {text}
    </span>
  )
}
