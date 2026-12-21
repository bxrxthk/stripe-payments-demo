// Card helpers for the static preview's sample payment form only.
// The real app never handles card numbers: Stripe's Payment Element collects them.

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'rupay' | 'unknown'

export function detectBrand(digits: string): CardBrand {
  if (/^4/.test(digits)) return 'visa'
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return 'mastercard'
  if (/^3[47]/.test(digits)) return 'amex'
  if (/^(6011|65|64[4-9])/.test(digits)) return 'discover'
  if (/^(60|81|82|508)/.test(digits)) return 'rupay'
  return 'unknown'
}

export function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '')
  const brand = detectBrand(digits)
  if (brand === 'amex') {
    const d = digits.slice(0, 15)
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10)].filter(Boolean).join(' ')
  }
  return digits.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function luhnValid(digits: string): boolean {
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i])
    if (double) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    double = !double
  }
  return digits.length > 0 && sum % 10 === 0
}

export function cardNumberError(value: string): string | null {
  const digits = value.replace(/\D/g, '')
  if (!digits) return 'Enter your card number'
  const expected = detectBrand(digits) === 'amex' ? 15 : 16
  if (digits.length < expected) return 'Your card number is incomplete'
  if (!luhnValid(digits)) return 'Your card number is invalid'
  return null
}

export function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length === 1 && Number(digits) > 1) return `0${digits} / `
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits
}

export function expiryError(value: string, now = new Date()): string | null {
  const digits = value.replace(/\D/g, '')
  if (!digits) return 'Enter the expiry date'
  if (digits.length < 4) return 'Your expiry date is incomplete'
  const month = Number(digits.slice(0, 2))
  const year = 2000 + Number(digits.slice(2))
  if (month < 1 || month > 12) return 'Enter a valid month'
  const endOfMonth = new Date(year, month, 1)
  if (endOfMonth <= now) return 'This card has expired'
  return null
}

export function cvcError(value: string, brand: CardBrand): string | null {
  const len = brand === 'amex' ? 4 : 3
  if (!value) return 'Enter the security code'
  if (value.length < len) return 'Your security code is incomplete'
  return null
}

export function upiError(value: string): string | null {
  if (!value) return 'Enter your UPI ID'
  return /^[\w.-]{2,}@[a-z]{2,}$/i.test(value) ? null : 'Enter a UPI ID like name@bank'
}
