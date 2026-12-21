const BRANDS: Record<string, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'Amex',
  discover: 'Discover',
  jcb: 'JCB',
  unionpay: 'UnionPay',
  diners: 'Diners',
  rupay: 'RuPay',
}

export function brandName(brand: string | null): string {
  return brand ? (BRANDS[brand] ?? brand) : 'Card'
}

export function cardLabel(brand: string | null, last4: string | null): string | null {
  if (!last4) return null
  return `${brandName(brand)} •••• ${last4}`
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(
    new Date(iso),
  )
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(iso))
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso))
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(value === 1 || value === 0 ? 0 : 1)}%`
}

export function itemsSummary(items: { name: string; quantity: number }[]): string {
  if (items.length === 0) return '—'
  const [first, ...rest] = items
  const head = first.quantity > 1 ? `${first.name} × ${first.quantity}` : first.name
  return rest.length ? `${head} + ${rest.length} more` : head
}
