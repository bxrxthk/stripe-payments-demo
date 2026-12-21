const ZERO_DECIMAL = new Set(['bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf'])

/** Stripe amounts are in the smallest currency unit (cents for USD). */
export function minorUnitFactor(currency: string): number {
  return ZERO_DECIMAL.has(currency.toLowerCase()) ? 1 : 100
}

export function formatMoney(amount: number, currency = 'usd'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount / minorUnitFactor(currency))
}

/** Turns what someone typed ("12.50") into minor units (1250). Returns null when it isn't a valid amount. */
export function parseMoneyInput(value: string, currency = 'usd'): number | null {
  const cleaned = value.replace(/[^0-9.]/g, '')
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null
  const minor = Math.round(parseFloat(cleaned) * minorUnitFactor(currency))
  return minor > 0 ? minor : null
}
