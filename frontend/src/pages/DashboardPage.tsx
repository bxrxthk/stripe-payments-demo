import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshIcon, UndoIcon } from '../components/Icons'
import { RefundDialog } from '../components/RefundDialog'
import { Spinner } from '../components/Spinner'
import { StatusBadge } from '../components/StatusBadge'
import { api, ApiError } from '../lib/api'
import { cardLabel, formatDate, formatPercent } from '../lib/format'
import { formatMoney } from '../lib/money'
import type { Payment, PaymentStatus, PaymentSummary } from '../lib/types'

type Filter = 'ALL' | PaymentStatus

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'SUCCEEDED', label: 'Succeeded' },
  { value: 'PARTIALLY_REFUNDED', label: 'Partially refunded' },
  { value: 'REFUNDED', label: 'Refunded' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'PENDING', label: 'Pending' },
]

export function DashboardPage() {
  const [filter, setFilter] = useState<Filter>('ALL')
  const [payments, setPayments] = useState<Payment[] | null>(null)
  const [summary, setSummary] = useState<PaymentSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [refunding, setRefunding] = useState<Payment | null>(null)
  const [flash, setFlash] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [list, totals] = await Promise.all([
        api.payments(filter === 'ALL' ? undefined : filter),
        api.summary(),
      ])
      setPayments(list)
      setSummary(totals)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load payments')
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 4000)
    return () => clearTimeout(t)
  }, [flash])

  function onRefunded(updated: Payment) {
    setRefunding(null)
    setFlash(`Refunded ${formatMoney(updated.amountRefunded, updated.currency)} to ${updated.customerName ?? 'the customer'}`)
    load()
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <p className="eyebrow">Payments</p>
          <h1>Dashboard</h1>
        </div>
        <button className="button button-outline" onClick={load} disabled={loading}>
          {loading ? <Spinner label="Refreshing" /> : <RefreshIcon width={16} height={16} />}
          Refresh
        </button>
      </div>

      <section className="kpis" aria-label="Summary">
        <Kpi label="Gross volume" value={summary ? formatMoney(summary.grossVolume, summary.currency) : null} />
        <Kpi
          label="Net volume"
          value={summary ? formatMoney(summary.netVolume, summary.currency) : null}
          hint={summary && summary.refundedVolume > 0 ? `${formatMoney(summary.refundedVolume, summary.currency)} refunded` : undefined}
        />
        <Kpi label="Successful payments" value={summary ? String(summary.succeededCount) : null} hint={summary ? `${summary.failedCount} failed or expired` : undefined} />
        <Kpi label="Success rate" value={summary ? formatPercent(summary.successRate) : null} />
      </section>

      <section className="panel">
        <div className="panel-toolbar">
          <div className="tabs" role="tablist" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                role="tab"
                aria-selected={filter === f.value}
                className={`tab ${filter === f.value ? 'active' : ''}`}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="alert panel-alert">{error}</p>}

        {payments && payments.length === 0 && !error ? (
          <div className="empty">
            <p className="strong">No payments here yet</p>
            <p className="muted small">
              Make a test purchase in the <Link to="/">store</Link> and it will show up here once Stripe confirms it.
            </p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Amount</th>
                <th>Status</th>
                <th>Customer</th>
                <th>Payment method</th>
                <th>Date</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {(payments ?? []).map((p) => (
                <tr key={p.id}>
                  <td data-label="Amount">
                    <span className="amount">{formatMoney(p.amountTotal, p.currency)}</span>
                    <span className="currency">{p.currency.toUpperCase()}</span>
                    {p.amountRefunded > 0 && p.status === 'PARTIALLY_REFUNDED' && (
                      <div className="muted small">{formatMoney(p.amountRefunded, p.currency)} refunded</div>
                    )}
                  </td>
                  <td data-label="Status">
                    <StatusBadge status={p.status} />
                  </td>
                  <td data-label="Customer">
                    {p.customerName || p.customerEmail ? (
                      <>
                        <div className="strong">{p.customerName ?? p.customerEmail}</div>
                        {p.customerName && p.customerEmail && <div className="muted small">{p.customerEmail}</div>}
                      </>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td data-label="Payment method" className="mono small">
                    {cardLabel(p.cardBrand, p.cardLast4) ?? <span className="muted">—</span>}
                  </td>
                  <td data-label="Date" className="nowrap">
                    {formatDate(p.createdAt)}
                  </td>
                  <td className="actions">
                    {p.refundableAmount > 0 && (
                      <button className="button button-ghost button-sm" onClick={() => setRefunding(p)}>
                        <UndoIcon width={15} height={15} />
                        Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {payments === null &&
                Array.from({ length: 4 }, (_, i) => (
                  <tr key={i} className="skeleton-row">
                    <td colSpan={6}>
                      <span className="skeleton-line" />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </section>

      {refunding && <RefundDialog payment={refunding} onClose={() => setRefunding(null)} onRefunded={onRefunded} />}
      {flash && (
        <div className="toast" role="status">
          {flash}
        </div>
      )}
    </div>
  )
}

function Kpi({ label, value, hint }: { label: string; value: string | null; hint?: string }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value ?? <span className="skeleton-line short" />}</span>
      {hint && <span className="kpi-hint">{hint}</span>}
    </div>
  )
}
