import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RevenueChart } from '../../components/dashboard/RevenueChart'
import { Flow } from '../../components/motion/Flow'
import { StatusBreakdown } from '../../components/dashboard/StatusBreakdown'
import { change, dailySeries, inRange, kpis } from '../../lib/dashboard'
import { useDisplayMoney } from '../../lib/settings'
import { useDashboardData } from '../../lib/DashboardData'

const SPANS = [7, 14, 30]

/** How sales are moving: the answer first, then the chart and the outcomes it rests on. */
export function TrendsPage() {
  const { payments, error } = useDashboardData()
  const dm = useDisplayMoney()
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
        <div className="ov-seg" role="radiogroup" aria-label="Period">
          {SPANS.map((d) => (
            <button key={d} role="radio" aria-checked={days === d} aria-label={`${d} days`} onClick={() => setDays(d)}>
              {days === d && <motion.span layoutId="trends-seg-pill" className="ov-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span>{d}d</span>
            </button>
          ))}
        </div>
      </div>

      {error && <p className="note bad">{error}</p>}

      {data && (
        <p className="answer">
          <strong className="num"><Flow value={dm.cents(data.now.gross)} currency={dm.code} locale={dm.locale} /></strong> came in over the last {days} days
          {data.delta !== null && (
            <>
              , {data.delta >= 0 ? 'up' : 'down'} <strong className="num">{Math.abs(data.delta * 100).toFixed(0)}%</strong>{' '}
              on the {days} days before
            </>
          )}
          . <strong className="num"><Flow value={data.now.successRate} kind="percent" /></strong> of finished payments went through.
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
