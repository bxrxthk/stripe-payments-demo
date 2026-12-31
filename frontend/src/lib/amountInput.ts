/**
 * What someone typed or pasted into an amount box, cleaned to a plain decimal: digits, one ".",
 * at most two decimals. Both "." and "," work as the decimal mark (phone number pads in many
 * countries show ","); when both appear, as in a pasted "1,234.56", the last one is the decimal
 * mark and the others are thousands separators. Letters, signs, spaces and currency symbols go.
 */
export function cleanAmount(raw: string, maxWhole = 10): string {
  const s = raw.replace(/[^\d.,]/g, '')
  const lastMark = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','))
  let whole = s
  let frac: string | undefined
  if (lastMark >= 0) {
    const tail = s.slice(lastMark + 1)
    const head = s.slice(0, lastMark)
    // "1,234" or "12.345.678" (groups of three after every mark) reads as thousands, not decimals
    const groups = s.split(/[.,]/)
    const looksGrouped = groups.length > 1 && groups.slice(1).every((g) => g.length === 3) && !/[.,]$/.test(s)
    const marks = new Set(s.replace(/\d/g, ''))
    if (looksGrouped && (marks.size === 1 && groups.length > 2)) {
      whole = s
    } else {
      whole = head
      frac = tail
    }
  }
  whole = whole.replace(/[.,]/g, '').replace(/^0+(?=\d)/, '').slice(0, maxWhole)
  if (frac === undefined) return whole
  frac = frac.replace(/[.,]/g, '').slice(0, 2)
  return `${whole || '0'}.${frac}`
}

/**
 * The font size that keeps a figure whole in its box: the base size if it fits, otherwise
 * shrunk in step with the box, never below `min`. `long` says that even `min` doesn't fit,
 * so the figure should take a line of its own.
 */
export function fitSize(base: number, min: number, avail: number, natural: number) {
  if (!(natural > 0) || !(avail > 0)) return { size: base, long: false }
  const fit = (base * avail) / natural
  if (fit >= base) return { size: base, long: false }
  if (fit >= min) return { size: Math.floor(fit * 10) / 10, long: false }
  return { size: min, long: true }
}
