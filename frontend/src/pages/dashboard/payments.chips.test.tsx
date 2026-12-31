import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// The chip row follows the filter in both directions when it changes from the bar or a chip.
test('picking Failed on the bar slides the chips right; picking Paid slides them back', async () => {
  vi.stubEnv('VITE_PREVIEW', 'true')
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
  window.scrollTo = (() => {}) as never
  const isChip = (el: Element) => !!el.parentElement?.classList.contains('py-outcomes')
  const isRow = (el: Element) => el.classList.contains('py-outcomes')
  const at = new WeakMap<Element, number>()
  const calls: number[] = []
  const restore: (() => void)[] = []
  const stub = (proto: object, key: string, get: (this: HTMLElement) => number) => {
    const old = Object.getOwnPropertyDescriptor(proto, key)!
    Object.defineProperty(proto, key, {
      configurable: true,
      get(this: HTMLElement) {
        return isChip(this) || isRow(this) ? get.call(this) : old.get!.call(this)
      },
    })
    restore.push(() => Object.defineProperty(proto, key, old))
  }
  // Five chips of 130px in a 360px row
  stub(HTMLElement.prototype, 'offsetLeft', function () { return [...this.parentElement!.children].indexOf(this) * 130 })
  stub(HTMLElement.prototype, 'offsetWidth', () => 130)
  stub(Element.prototype, 'clientWidth', function () { return isRow(this) ? 360 : 130 })
  stub(Element.prototype, 'scrollWidth', function () { return isRow(this) ? 650 : 130 })
  stub(Element.prototype, 'scrollLeft', function () { return at.get(this) ?? 0 })
  Element.prototype.scrollTo = function (this: Element, o?: ScrollToOptions | number) {
    if (typeof o === 'object' && isRow(this)) {
      calls.push(o.left ?? 0)
      at.set(this, o.left ?? 0)
    }
  } as never

  const { installMockApi } = await import('../../preview/mockApi')
  installMockApi()
  const { default: App } = await import('../../App')
  window.history.pushState({}, '', '/')
  const user = userEvent.setup()
  render(<App />)
  await user.click((await screen.findAllByRole('link', { name: 'Dashboard' }))[0])
  await user.click((await screen.findAllByRole('link', { name: 'Payments' }))[0])
  await user.click(await screen.findByRole('radio', { name: 'All time' }, { timeout: 6000 }))

  await user.click(screen.getByRole('button', { name: /^Failed: \d+\. Show only these/ }))
  expect(screen.getByRole('tab', { name: /Failed/ })).toHaveAttribute('aria-selected', 'true')
  expect(calls.at(-1)).toBe(275) // Failed (4th chip) centred: 390 - (360 - 130) / 2
  expect(screen.getByText(/Didn't go through, so far/)).toBeInTheDocument()

  await user.click(screen.getByRole('tab', { name: /Paid/ }))
  expect(calls.at(-1)).toBe(15) // Paid (2nd chip) back in view from the right
  expect(screen.getByText(/^Paid, so far/)).toBeInTheDocument()

  await user.click(screen.getByRole('tab', { name: /^All/ }))
  expect(calls.at(-1)).toBe(0)
  expect(screen.getByText(/You kept, so far/)).toBeInTheDocument()
  restore.forEach((r) => r())
}, 25000)
