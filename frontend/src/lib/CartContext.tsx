import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'
import { cartReducer, type CartAction, type CartLine } from './cart'

const STORAGE_KEY = 'lumora.cart'

interface CartContextValue {
  lines: CartLine[]
  dispatch: (action: CartAction) => void
}

const CartContext = createContext<CartContextValue | null>(null)

function load(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as CartLine[]) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, undefined, load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    } catch {
      // Storage can be unavailable (private mode, sandboxed frames); the cart still works for this visit.
    }
  }, [lines])

  return <CartContext.Provider value={{ lines, dispatch }}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
