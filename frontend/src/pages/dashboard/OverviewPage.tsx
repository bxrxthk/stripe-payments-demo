import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertIcon, ArrowRightIcon, StoreIcon, UndoIcon } from '../../components/Icons'
import { StatusBadge } from '../../components/StatusBadge'
import { RevenueChart } from '../../components/dashboard/RevenueChart'
import { StatusBreakdown } from '../../components/dashboard/StatusBreakdown'
import { change, dailySeries, inRange, isPaid, kpis } from '../../lib/dashboard'
import { useDashboardData } from '../../lib/DashboardData'
import { formatDate, formatPercent, itemsSummary } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import type { Payment } from '../../lib/types'

const RANGES = [
  { days: 1, label: 'Today' },
  { days: 7, label: '7 days' },
  { days: 14, label: '14 days' },
]

const TWO_DAYS = 2 * 86_400_000

export function OverviewPage() {
  const { payments, error } = useDashboardData()
  const [days, setDays] = useState(7)
  const navigate = useNavigate()

  const data = useMemo(() => {
    if (!payments) return null
    const current = inRange(payments, days)
    const now = kpis(current)
    const before = kpis(inRange(payments, days, days))
    // Estimated from this app's payments: money paid more than two days ago counts as settled.
    let settled = 0
    let onTheWay = 0
    const cutoff = Date.now() - TWO_DAYS
    for (const p of payments) {
      if (!isPaid(p)) continue
      const net = p.amountTotal - p.amountRefunded
      if (new Date(p.paidAt ?? p.createdAt).getTime() < cutoff) settled += net
      else onTheWay += net
    }
    return {
      current,
      now,
      grossChange: change(now.gross, before.gross),
      series: dailySeries(payments, Math.max(days, 7)),
      settled,
      onTheWay,
    }
  }, [payments, days])

  const failedCount = data?.now.failed ?? 0

  return (
    <div className="overview">
      <div className="overview-head">
        <p className="page-sub">Money in, refunds and anything that needs a look.</p>
        <div className="segmented segmented-sm" role="radiogroup" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r.days}
              role="radio"
              aria-checked={days === r.days}
              className={days === r.days ? 'active' : ''}
              onClick={() => setDays(r.days)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="banner banner-danger">{error}</p>}

      <section className="kpi-strip" aria-label="Key numbers">
        <Kpi
          label="Gross volume"
          value={data && formatMoney(data.now.gross)}
          foot={
            data?.grossChange != null ? (
              <>
                <span className={`delta ${data.grossChange >= 0 ? 'up' : 'down'}`}>
                  {data.grossChange >= 0 ? '+' : '−'}
                  {Math.abs(data.grossChange * 100).toFixed(0)}%
                </span>
                <span>vs the previous {days === 1 ? 'day' : `${days} days`}</span>
              </>
            ) : (
              <span>Successful payments, before refunds</span>
            )
          }
        />
        <Kpi
          label="Net volume"
          value={data && formatMoney(data.now.net)}
          foot={<span>{data && data.now.refunded > 0 ? `${formatMoney(data.now.refunded)} refunded` : 'No refunds'}</span>}
        />
        <Kpi
          label="Successful payments"
          value={data && String(data.now.succeeded)}
          foot={<span>{data ? `${formatPercent(data.now.successRate)} of finished payments` : ''}</span>}
        />
        <Kpi
          label="Failed payments"
          value={data && String(failedCount)}
          danger={failedCount > 0}
          foot={
            failedCount > 0 ? (
              <Link to="/dashboard/payments?status=FAILED" className="kpi-link">
                Review them <ArrowRightIcon width={13} height={13} />
              </Link>
            ) : (
              <span>Nothing failed</span>
            )
          }
        />
      </section>

      <section className="overview-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Gross volume</h2>
              <p>Successful payments per day</p>
            </div>
          </div>
          {data ? <RevenueChart points={data.series} /> : <div className="skeleton chart-skeleton" />}
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Balance</h2>
              <p>Estimated from payments in this app</p>
            </div>
          </div>
          <div className="balance-tile">
            <span className="flag" aria-hidden="true">
              <UsFlag />
            </span>
            <div>
              <span className="balance-label">US dollar, settled</span>
              <span className="balance-amount">{data ? formatMoney(data.settled) : '—'}</span>
            </div>
          </div>
          <div className="row-link static">
            <span className="row-icon">
              <ClockGlyph />
            </span>
            <div className="row-text">
              <strong>On the way</strong>
              <span>Paid in the last two days</span>
            </div>
            <span className="row-amount">{data ? formatMoney(data.onTheWay) : '—'}</span>
          </div>

          <h3 className="panel-sub">Shortcuts</h3>
          <div className="row-list">
            <RowLink
              to="/dashboard/payments?status=FAILED"
              icon={<AlertIcon width={18} height={18} />}
              title="Review failed payments"
              text="See why cards were declined"
            />
            <RowLink
              to="/dashboard/payments?status=SUCCEEDED"
              icon={<UndoIcon width={18} height={18} />}
              title="Refund a payment"
              text="Full or partial, straight to the card"
            />
            <RowLink
              to="/"
              icon={<StoreIcon width={18} height={18} />}
              title="Make a test purchase"
              text="Try the checkout with a test card"
            />
          </div>
        </div>
      </section>

      <section className="overview-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Recent payments</h2>
              <p>The latest six, newest first</p>
            </div>
            <Link to="/dashboard/payments" className="link-btn">
              View all
            </Link>
          </div>
          <div className="row-list">
            {payments
              ? payments.slice(0, 6).map((p) => <PaymentRow key={p.id} payment={p} onOpen={() => navigate(`/dashboard/payments?id=${p.id}`)} />)
              : Array.from({ length: 5 }, (_, i) => <div key={i} className="skeleton row-skeleton" />)}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Payment outcomes</h2>
              <p>{data ? `${data.current.length} payments in this period` : ' '}</p>
            </div>
          </div>
          {data ? (
            <StatusBreakdown payments={data.current} onSelect={(s) => navigate(`/dashboard/payments?status=${s}`)} />
          ) : (
            <div className="skeleton list-skeleton" />
          )}
        </div>
      </section>
    </div>
  )
}

function Kpi({ label, value, foot, danger }: { label: string; value: string | null | undefined; foot: ReactNode; danger?: boolean }) {
  return (
    <div className={`kpi ${danger ? 'kpi-danger' : ''}`}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value num">{value ?? <span className="skeleton line short" />}</span>
      <span className="kpi-foot">{foot}</span>
    </div>
  )
}

function RowLink({ to, icon, title, text }: { to: string; icon: ReactNode; title: string; text: string }) {
  return (
    <Link to={to} className="row-link">
      <span className="row-icon">{icon}</span>
      <span className="row-text">
        <strong>{title}</strong>
        <span>{text}</span>
      </span>
      <ArrowRightIcon width={16} height={16} className="row-arrow" />
    </Link>
  )
}

const AVATAR_TONES = ['blue', 'mint', 'violet', 'amber', 'rose']

function initials(name: string | null, email: string | null): string {
  const source = name ?? email ?? '?'
  return source
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
}

function PaymentRow({ payment: p, onOpen }: { payment: Payment; onOpen: () => void }) {
  const key = (p.customerEmail ?? p.id).split('').reduce((n, c) => n + c.charCodeAt(0), 0)
  return (
    <button className="row-link" onClick={onOpen}>
      <span className={`avatar avatar-${AVATAR_TONES[key % AVATAR_TONES.length]}`} aria-hidden="true">
        {initials(p.customerName, p.customerEmail)}
      </span>
      <span className="row-text">
        <strong>{p.customerName ?? p.customerEmail ?? 'Guest'}</strong>
        <span>
          {itemsSummary(p.items)}, {formatDate(p.createdAt)}
        </span>
      </span>
      <span className="row-end">
        <span className="row-amount">{formatMoney(p.amountTotal, p.currency)}</span>
        <StatusBadge status={p.status} />
      </span>
    </button>
  )
}

function UsFlag() {
  return (
    <svg viewBox="0 0 30 20">
      <rect width="30" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#c8102e" />
      ))}
      <rect width="13" height={(20 / 13) * 7} fill="#0a3161" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={1.8 + (i % 4) * 3.1} cy={1.9 + Math.floor(i / 4) * 3.2} r="0.55" fill="#fff" />
      ))}
    </svg>
  )
}

function ClockGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  )
}
