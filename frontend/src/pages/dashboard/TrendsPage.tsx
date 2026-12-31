import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RevenueChart } from '../../components/dashboard/RevenueChart'
import { CountUp } from '../../components/motion/CountUp'
import { StatusBreakdown } from '../../components/dashboard/StatusBreakdown'
import { change, dailySeries, inRange, kpis } from '../../lib/dashboard'
import { useDashboardData } from '../../lib/DashboardData'
import { formatPercent } from '../../lib/format'
import { formatMoney } from '../../lib/money'

const SPANS = [7, 14, 30]

/** How sales are moving: the answer first, then the chart and the outcomes it rests on. */
export function TrendsPage() {
  const { payments, error } = useDashboardData()
  const [days, setDays] = useState(14)
  const navigate = useNavigate()

  const data = useMemo(() => {
    if (!payments) return null
    const current = inRange(payments, days)
    const now = kpis(current)
    const before = kpis(inRange(payments, days, days))
    return { current, now, delta: change(now.gross, before.gross), series: dailySeries(payments, days) }
  }, [payments, days])

  return (
    <div className="trends">
      <div className="scope-row">
        <div className="seg" role="radiogroup" aria-label="Period">
          {SPANS.map((d) => (
            <button key={d} role="radio" aria-checked={days === d} onClick={() => setDays(d)}>
              {d} days
            </button>
          ))}
        </div>
      </div>

      {error && <p className="note bad">{error}</p>}

      {data && (
        <p className="answer">
          <strong className="num"><CountUp value={data.now.gross} format={(n) => formatMoney(Math.round(n))} /></strong> came in over the last {days} days
          {data.delta !== null && (
            <>
              , {data.delta >= 0 ? 'up' : 'down'} <strong className="num">{Math.abs(data.delta * 100).toFixed(0)}%</strong>{' '}
              on the {days} days before
            </>
          )}
          . <strong className="num"><CountUp value={data.now.successRate} format={(n) => formatPercent(n)} /></strong> of finished payments went through.
        </p>
      )}

      <div className="trends-grid">
        <section className="block">
          <h2>Money in per day</h2>
          <p className="block-sub">Paid payments before refunds, by the day they were made</p>
          {data ? <RevenueChart points={data.series} /> : <div className="skeleton chart-skeleton" />}
        </section>
        <section className="block">
          <h2>How payments ended</h2>
          <p className="block-sub">
            {data ? `${data.current.length} payments in the last ${days} days. Select one to see them.` : ' '}
          </p>
          {data ? (
            <StatusBreakdown payments={data.current} onSelect={(s) => navigate(`/dashboard/payments?status=${s}`)} />
          ) : (
            <div className="skeleton list-skeleton" />
          )}
        </section>
      </div>
    </div>
  )
}
