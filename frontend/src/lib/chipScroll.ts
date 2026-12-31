/**
 * Where a sideways row of chips should scroll so the picked chip is fully in view, centred where
 * the row allows; the first chip ("All") goes back to the start. Null when no scroll is needed.
 */
export function chipScrollTarget(r: {
  rowWidth: number
  scrollWidth: number
  scrollLeft: number
  chipLeft: number
  chipWidth: number
  first: boolean
}): number | null {
  const max = Math.max(0, r.scrollWidth - r.rowWidth)
  if (max <= 0) return null
  if (r.first) return r.scrollLeft > 0 ? 0 : null
  const inView = r.chipLeft >= r.scrollLeft && r.chipLeft + r.chipWidth <= r.scrollLeft + r.rowWidth
  if (inView) return null
  const centred = r.chipLeft - (r.rowWidth - r.chipWidth) / 2
  return Math.round(Math.min(max, Math.max(0, centred)))
}

/** How much of the row is hidden on each side, for the soft fades at its edges. */
export function hiddenSides(scrollLeft: number, rowWidth: number, scrollWidth: number) {
  return { left: scrollLeft > 1, right: scrollLeft + rowWidth < scrollWidth - 1 }
}
