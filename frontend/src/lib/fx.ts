// Sample conversion rates for the demo, labelled as such wherever they show. No live data.
export type Ccy = 'USD' | 'EUR' | 'INR'

export const CURRENCIES = [
  { code: 'USD' as Ccy, name: 'US dollar', locale: 'en-US', rate: 1, metal: 'brass' as const, sign: '$', tone: 'usd' },
  { code: 'EUR' as Ccy, name: 'Euro', locale: 'de-DE', rate: 0.92, metal: 'euro' as const, sign: '€', tone: 'eur' },
  { code: 'INR' as Ccy, name: 'Indian rupee', locale: 'en-IN', rate: 85.45, metal: 'rupee' as const, sign: '₹', tone: 'inr' },
]

export const ccy = (code: Ccy) => CURRENCIES.find((c) => c.code === code)!

/** Cents in one currency to a formatted string in that currency. */
export const inCurrency = (cents: number, code: string, locale: string) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: code }).format(cents / 100)

export const fmt = (cents: number, code: Ccy) => inCurrency(Math.round(cents), code, ccy(code).locale)

/** How many units of `to` one unit of `from` buys. */
export const rateOf = (from: Ccy, to: Ccy) => ccy(to).rate / ccy(from).rate

/** A rate shown to a sensible number of places: 85.45, 0.9200, 0.0108. */
export const showRate = (r: number) => (r >= 10 ? r.toFixed(2) : r >= 1 ? r.toFixed(3) : r.toFixed(4))
