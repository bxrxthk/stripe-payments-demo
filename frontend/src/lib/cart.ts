export interface CartLine {
  productId: string
  quantity: number
}

export type CartAction =
  | { type: 'add'; productId: string }
  | { type: 'setQuantity'; productId: string; quantity: number }
  | { type: 'remove'; productId: string }
  | { type: 'clear' }

export const MAX_PER_PRODUCT = 10

export function cartReducer(state: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case 'add': {
      const existing = state.find((l) => l.productId === action.productId)
      if (!existing) return [...state, { productId: action.productId, quantity: 1 }]
      return state.map((l) =>
        l.productId === action.productId ? { ...l, quantity: Math.min(l.quantity + 1, MAX_PER_PRODUCT) } : l,
      )
    }
    case 'setQuantity': {
      if (action.quantity <= 0) return state.filter((l) => l.productId !== action.productId)
      return state.map((l) =>
        l.productId === action.productId ? { ...l, quantity: Math.min(action.quantity, MAX_PER_PRODUCT) } : l,
      )
    }
    case 'remove':
      return state.filter((l) => l.productId !== action.productId)
    case 'clear':
      return []
  }
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((n, l) => n + l.quantity, 0)
}
