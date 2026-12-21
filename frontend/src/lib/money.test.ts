import { formatMoney, parseMoneyInput } from './money'

describe('formatMoney', () => {
  it('formats cents as dollars', () => {
    expect(formatMoney(8900, 'usd')).toBe('$89.00')
    expect(formatMoney(123456, 'usd')).toBe('$1,234.56')
  })

  it('handles zero-decimal currencies', () => {
    expect(formatMoney(500, 'jpy')).toBe('¥500')
  })
})

describe('parseMoneyInput', () => {
  it('turns typed amounts into minor units', () => {
    expect(parseMoneyInput('12.5')).toBe(1250)
    expect(parseMoneyInput('$20')).toBe(2000)
    expect(parseMoneyInput('0.01')).toBe(1)
  })

  it('rejects invalid or empty amounts', () => {
    expect(parseMoneyInput('')).toBeNull()
    expect(parseMoneyInput('0')).toBeNull()
    expect(parseMoneyInput('1.234')).toBeNull()
    expect(parseMoneyInput('abc')).toBeNull()
  })
})
