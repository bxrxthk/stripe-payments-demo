import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckIcon, SearchIcon } from '../../components/Icons'
import { STATUS_LABELS, StatusBadge } from '../../components/StatusBadge'
import { PaymentDrawer } from '../../components/dashboard/PaymentDrawer'
import { RefundDialog } from '../../components/dashboard/RefundDialog'
import { useDashboardData } from '../../lib/DashboardData'
import { cardLabel, formatDate, itemsSummary } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import type { Payment, PaymentStatus } from '../../lib/types'

type Filter = 'ALL' | 'SUCCEEDED' | 'REFUNDED' | 'FAILED' | 'OTHER'
const FILTERS: { value: Filter; label: string; match: (s: PaymentStatus) => boolean }[] = [
  { value: 'ALL', label: 'All', match: () => true },
  { value: 'SUCCEEDED', label: 'Succeeded', match: (s) => s === 'SUCCEEDED' },
  { value: 'REFUNDED', label: 'Refunded', match: (s) => s === 'REFUNDED' || s === 'PARTIALLY_REFUNDED' },
  { value: 'FAILED', label: 'Failed', match: (s) => s === 'FAILED' },
  { value: 'OTHER', label: 'Incomplete or canceled', match: (s) => s === 'PENDING' || s === 'CANCELED' },
]
const PAGE_SIZE = 12

function filterFromStatus(s: string | null): Filter {
  if (!s) return 'ALL'
  if (s === 'PARTIALLY_REFUNDED') return 'REFUNDED'
  if (s === 'PENDING' || s === 'CANCELED') return 'OTHER'
  return (FILTERS.find((f) => f.value === s)?.value ?? 'ALL') as Filter
}

export function PaymentsPage() {
  const { payments, error, replace } = useDashboardData()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(() => params.get('q') ?? '')
  const [filter, setFilter] = useState<Filter>(() => filterFromStatus(params.get('status')))
  const statusParam = params.get('status')
  const queryParam = params.get('q')

  // Follow the sidebar links and the sidebar search, which change the address.
  useEffect(() => setFilter(filterFromStatus(statusParam)), [statusParam])
  useEffect(() => {
    if (queryParam !== null) setQuery(queryParam)
  }, [queryParam])
  const [sort, setSort] = useState<'newest' | 'oldest' | 'amount'>('newest')
  const [page, setPage] = useState(0)
  const [refunding, setRefunding] = useState<Payment | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const selectedId = params.get('id')
  const selected = payments?.find((p) => p.id === selectedId) ?? null

  useEffect(() => setPage(0), [query, filter, sort])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.value, payments?.filter((p) => f.match(p.status)).length ?? 0])),
    [payments],
  )

  const rows = useMemo(() => {
    if (!payments) return []
    const q = query.trim().toLowerCase()
    const match = FILTERS.find((f) => f.value === filter)!.match
    const list = payments.filter(
      (p) =>
        match(p.status) &&
        (!q ||
          [p.customerName, p.customerEmail, p.id, p.paymentIntentId, p.cardLast4, ...p.items.map((i) => i.name)]
            .filter(Boolean)
            .some((v) => v!.toLowerCase().includes(q)) ||
          (p.amountTotal / 100).toFixed(2).includes(q)),
    )
    return list.sort((a, b) =>
      sort === 'amount'
        ? b.amountTotal - a.amountTotal
        : sort === 'oldest'
          ? a.createdAt.localeCompare(b.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
    )
  }, [payments, query, filter, sort])

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const visible = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)

  const open = (id: string | null) => {
    const next = new URLSearchParams(params)
    if (id) next.set('id', id)
    else next.delete('id')
    setParams(next, { replace: true })
  }

  return (
    <div className="payments-page">
      <p className="page-sub">
        {payments ? `${payments.length} payments. Select one to see its details or refund it.` : 'Loading payments'}
      </p>

      {error && <p className="banner banner-danger">{error}</p>}

      <div className="card table-card">
        <div className="toolbar">
          <div className="filter-chips" role="tablist" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                role="tab"
                aria-selected={filter === f.value}
                className={`filter-chip ${filter === f.value ? 'active' : ''}`}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
                <span className="count">{counts[f.value]}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-right">
            <label className="search">
              <SearchIcon width={16} height={16} />
              <input
                type="search"
                placeholder="Search name, email, ID or amount"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search payments"
              />
            </label>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort payments">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="amount">Largest amount</option>
            </select>
          </div>
        </div>

        {payments && rows.length === 0 ? (
          <div className="empty-state">
            <h3>No payments match</h3>
            <p className="muted">Try another search or clear the filter.</p>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setQuery('')
                setFilter('ALL')
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th className="right">Amount</th>
                <th>Status</th>
                <th>Description</th>
                <th className="hide-sm">Customer</th>
                <th className="hide-md">Method</th>
                <th className="right">Date</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr
                  key={p.id}
                  className={`clickable ${p.id === selectedId ? 'selected' : ''}`}
                  onClick={() => open(p.id)}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && open(p.id)}
                >
                  <td className="right num strong">
                    {formatMoney(p.amountTotal, p.currency)}
                    {p.status === 'PARTIALLY_REFUNDED' && (
                      <span className="sub-amount">−{formatMoney(p.amountRefunded, p.currency)}</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="truncate">{itemsSummary(p.items)}</td>
                  <td className="hide-sm">
                    <div className="cell-2">
                      <span>{p.customerName ?? '—'}</span>
                      <span className="muted small">{p.customerEmail ?? ''}</span>
                    </div>
                  </td>
                  <td className="hide-md mono small">{cardLabel(p.cardBrand, p.cardLast4) ?? '—'}</td>
                  <td className="right nowrap muted">{formatDate(p.createdAt)}</td>
                </tr>
              ))}
              {!payments &&
                Array.from({ length: 8 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={6}>
                      <span className="skeleton line" />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}

        {rows.length > PAGE_SIZE && (
          <div className="pager">
            <span className="muted small">
              {page * PAGE_SIZE + 1}–{Math.min(rows.length, (page + 1) * PAGE_SIZE)} of {rows.length}
            </span>
            <div>
              <button className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= pages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <PaymentDrawer payment={selected} onClose={() => open(null)} onRefund={setRefunding} />
      {refunding && (
        <RefundDialog
          payment={refunding}
          onClose={() => setRefunding(null)}
          onRefunded={(updated) => {
            replace(updated)
            setRefunding(null)
            setToast(
              `Refunded ${formatMoney(updated.amountRefunded, updated.currency)} · now ${STATUS_LABELS[updated.status].toLowerCase()}`,
            )
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <span className="toast-check">
            <CheckIcon width={14} height={14} />
          </span>
          {toast}
        </div>
      )}
    </div>
  )
}
