import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, ApiError } from './api'
import type { Payment } from './types'

interface Value {
  payments: Payment[] | null
  error: string | null
  loading: boolean
  reload: () => Promise<void>
  replace: (p: Payment) => void
}

const Ctx = createContext<Value | null>(null)

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const [payments, setPayments] = useState<Payment[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setPayments(await api.payments())
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load payments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const replace = (updated: Payment) => setPayments((list) => list?.map((p) => (p.id === updated.id ? updated : p)) ?? null)

  return <Ctx.Provider value={{ payments, error, loading, reload, replace }}>{children}</Ctx.Provider>
}

export function useDashboardData(): Value {
  const v = useContext(Ctx)
  if (!v) throw new Error('useDashboardData must be used inside DashboardDataProvider')
  return v
}
