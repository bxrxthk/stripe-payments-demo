import { siAmericanexpress, siDiscover, siMastercard, siVisa } from 'simple-icons'
import type { CardBrand } from '../lib/card'

// Card network marks from Simple Icons (CC0). The marks are the networks' trademarks,
// shown only to say which card is being used.
const MARKS: Partial<Record<CardBrand, { title: string; path: string }>> = {
  visa: siVisa,
  mastercard: siMastercard,
  amex: siAmericanexpress,
  discover: siDiscover,
}

const NAMES: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  discover: 'Discover',
  rupay: 'RuPay',
  unknown: '',
}

/** The card network's mark in the current text colour, or its name where no mark is available. */
export function CardMark({ brand, size = 28, className = '' }: { brand: CardBrand; size?: number; className?: string }) {
  const mark = MARKS[brand]
  if (!mark) return <span className={`card-mark card-mark-text ${className}`}>{NAMES[brand]}</span>
  return (
    <svg className={`card-mark card-mark-${brand} ${className}`} viewBox="0 0 24 24" height={size} role="img" aria-label={NAMES[brand]}>
      <path d={mark.path} fill="currentColor" />
    </svg>
  )
}
