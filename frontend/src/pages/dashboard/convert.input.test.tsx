import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { cleanAmount, fitSize } from '../../lib/amountInput'
import { stepAt } from './ConvertPage'

test('amounts accept "." or "," as the decimal mark, two decimals at most, and nothing else', () => {
  expect(cleanAmount('12.5')).toBe('12.5')
  expect(cleanAmount('12,5')).toBe('12.5')
  expect(cleanAmount('12,345')).toBe('12.34') // one comma and three digits: a decimal mark, cut to two decimals
  expect(cleanAmount('1,234.56')).toBe('1234.56')
  expect(cleanAmount('1.234,56')).toBe('1234.56')
  expect(cleanAmount('1,234,567')).toBe('1234567')
  expect(cleanAmount('₹ 99,99,99,999.99')).toBe('999999999.99')
  expect(cleanAmount('abc12x.3y4z9')).toBe('12.34')
  expect(cleanAmount('-5e3')).toBe('53')
  expect(cleanAmount('.5')).toBe('0.5')
  expect(cleanAmount('0007')).toBe('7')
  expect(cleanAmount('12.')).toBe('12.')
})

test('a figure shrinks to fit its box, then takes a line of its own below the smallest size', () => {
  expect(fitSize(30, 16, 200, 150)).toEqual({ size: 30, long: false })
  expect(fitSize(30, 16, 180, 270)).toEqual({ size: 20, long: false })
  expect(fitSize(30, 16, 100, 400)).toEqual({ size: 16, long: true })
})

test('the slider marks sit where the thumb is at that share', () => {
  expect(stepAt(25)).toBe('calc(4px + (100% - 8px) * 0.25)')
  expect(stepAt(100)).toBe('calc(4px + (100% - 8px) * 1)')
})

test('the send amount opens the phone number pad: decimal pad, Done key, no keys drawn on the page', async () => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  window.matchMedia = ((q: string) => ({ matches: q.includes('760') || q.includes('coarse'), media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = (() => {}) as never
  const { installMockApi } = await import('../../preview/mockApi')
  installMockApi()
  const { default: App } = await import('../../App')
  window.history.pushState({}, '', '/')
  const user = userEvent.setup()
  render(<App />)
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  await user.click((await screen.findAllByRole('link', { name: 'Convert' }, { timeout: 4000 }))[0])
  const amount = await screen.findByLabelText('Amount in US dollar', undefined, { timeout: 8000 })
  expect(amount).toHaveAttribute('inputmode', 'decimal')
  expect(amount).toHaveAttribute('enterkeyhint', 'done')
  expect(amount).not.toHaveFocus()
  expect(screen.queryByRole('group', { name: 'Number pad' })).not.toBeInTheDocument()

  await user.type(amount, '12,345')
  expect(amount).toHaveValue('12.34')
  await user.clear(amount)
  await user.type(amount, 'x9y')
  expect(amount).toHaveValue('9')

  // While typing on a touch screen the dock steps aside
  expect(document.documentElement).toHaveClass('kb-open')
  amount.blur()
  expect(document.documentElement).not.toHaveClass('kb-open')

  const marks = document.querySelectorAll<HTMLElement>('.cv-steps button')
  const norm = (v: string) => {
    const d = document.createElement('div')
    d.style.left = v
    return d.style.left
  }
  expect([...marks].map((m) => m.style.left)).toEqual([25, 50, 75, 100].map((p) => norm(stepAt(p))))
}, 20000)
