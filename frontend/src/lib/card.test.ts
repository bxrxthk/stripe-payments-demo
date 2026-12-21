import { cardNumberError, detectBrand, expiryError, formatCardNumber, formatExpiry, luhnValid, upiError } from './card'

describe('card helpers', () => {
  it('detects brands from the first digits', () => {
    expect(detectBrand('4242')).toBe('visa')
    expect(detectBrand('5555')).toBe('mastercard')
    expect(detectBrand('2223')).toBe('mastercard')
    expect(detectBrand('3782')).toBe('amex')
    expect(detectBrand('9999')).toBe('unknown')
  })

  it('formats numbers the way they appear on the card', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242')
    expect(formatCardNumber('378282246310005')).toBe('3782 822463 10005')
  })

  it('validates with the Luhn check', () => {
    expect(luhnValid('4242424242424242')).toBe(true)
    expect(luhnValid('4242424242424241')).toBe(false)
    expect(cardNumberError('4242 4242 4242')).toBe('Your card number is incomplete')
    expect(cardNumberError('4242 4242 4242 4241')).toBe('Your card number is invalid')
  })

  it('checks the expiry date', () => {
    const now = new Date(2026, 11, 21)
    expect(formatExpiry('1228')).toBe('12 / 28')
    expect(expiryError('12 / 28', now)).toBeNull()
    expect(expiryError('11 / 26', now)).toBe('This card has expired')
    expect(expiryError('13 / 28', now)).toBe('Enter a valid month')
  })

  it('checks UPI IDs', () => {
    expect(upiError('maya@okbank')).toBeNull()
    expect(upiError('maya')).toBe('Enter a UPI ID like name@bank')
  })
})
