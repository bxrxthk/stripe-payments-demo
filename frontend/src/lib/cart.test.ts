import { MAX_PER_PRODUCT, cartCount, cartReducer } from './cart'

describe('cartReducer', () => {
  it('adds new products and increments existing ones', () => {
    let state = cartReducer([], { type: 'add', productId: 'mug' })
    state = cartReducer(state, { type: 'add', productId: 'mug' })
    state = cartReducer(state, { type: 'add', productId: 'lamp' })
    expect(state).toEqual([
      { productId: 'mug', quantity: 2 },
      { productId: 'lamp', quantity: 1 },
    ])
    expect(cartCount(state)).toBe(3)
  })

  it('caps the quantity per product', () => {
    const state = cartReducer([{ productId: 'mug', quantity: MAX_PER_PRODUCT }], { type: 'add', productId: 'mug' })
    expect(state[0].quantity).toBe(MAX_PER_PRODUCT)
  })

  it('removes a line when its quantity reaches zero', () => {
    const state = cartReducer([{ productId: 'mug', quantity: 1 }], {
      type: 'setQuantity',
      productId: 'mug',
      quantity: 0,
    })
    expect(state).toEqual([])
  })
})
