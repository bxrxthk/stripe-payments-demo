import { useEffect, useState } from 'react'
import { api } from './api'
import type { Product } from './types'

let cache: Product[] | null = null

export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(cache)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (cache) return
    api
      .products()
      .then((p) => {
        cache = p
        setProducts(p)
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not load products'))
  }, [])
  return { products, error }
}
