import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useMemo, useState, type PointerEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ProductArt } from '../../components/ProductArt'
import { RevenueChart } from '../../components/dashboard/RevenueChart'
import { CountUp } from '../../components/motion/CountUp'
import { STATUS_LABELS, STATUS_TONES } from '../../components/StatusBadge'
import { change, dailySeries, inRange, isPaid, kpis } from '../../lib/dashboard'
import { useDashboardData } from '../../lib/DashboardData'
import { brandName, formatDate, formatPercent } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import type { Payment } from '../../lib/types'

const PERIODS = [7, 14, 30] as const
type Period = (typeof PERIODS)[number]
const ACCENTS: Record<string, string> = {
  'desk-lamp': 'amber',
  'notebook-set': 'sage',
  'wireless-charger': 'slate',
  'ceramic-mug': 'clay',
  'desk-mat': 'ocean',
  'plant-pot': 'moss',
}
const money = (n: number) => formatMoney(Math.round(n))
const DAY = 86_400_000

/**
 * The dashboard's front page. A row of key figures with their trend, the volume chart,
 * a live feed of payments, top products and how customers paid. Switching the period
 * re-counts every figure from where it was.
 */
export function OverviewPage() {
  const { payments, error } = useDashboardData()
  const navigate = useNavigate()
  const [days, setDays] = useState<Period>(14)

  const data = useMemo(() => {
    if (!payments) return null
    const now = inRange(payments, days)
    const before = inRange(payments, days, days)
    const k = kpis(now)
    const p = kpis(before)
    const series = dailySeries(payments, days)
    const avg = k.succeeded ? k.gross / k.succeeded : 0
    const prevAvg = p.succeeded ? p.gross / p.succeeded : 0

    // Per-day series for the small trend lines under each figure.
    const start = new Date(series[0].date).getTime()
    const fin = Array.from({ length: days }, () => ({ ok: 0, bad: 0 }))
    for (const x of now) {
      const i = Math.floor((new Date(x.createdAt).setHours(0, 0, 0, 0) - start) / DAY)
      if (i < 0 || i >= days) continue
      if (isPaid(x)) fin[i].ok++
      else if (x.status === 'FAILED' || x.status === 'CANCELED') fin[i].bad++
    }
    const rate = fin.map((f) => (f.ok + f.bad ? f.ok / (f.ok + f.bad) : 1))

    const byProduct = new Map<string, { name: string; total: number; qty: number }>()
    const byMethod = new Map<string, number>()
    for (const x of now.filter(isPaid)) {
      for (const i of x.items) {
        const row = byProduct.get(i.productId) ?? { name: i.name, total: 0, qty: 0 }
        row.total += i.unitAmount * i.quantity
        row.qty += i.quantity
        byProduct.set(i.productId, row)
      }
      const m = x.cardBrand ? brandName(x.cardBrand) : 'UPI or wallet'
      byMethod.set(m, (byMethod.get(m) ?? 0) + x.amountTotal)
    }
    return {
      kpis: [
        { label: 'Net collected', value: k.net, fmt: money, delta: change(k.net, p.net), spark: series.map((d) => d.gross) },
        { label: 'Payments', value: now.length, fmt: (n: number) => String(Math.round(n)), delta: change(now.length, before.length), spark: series.map((d) => d.count) },
        { label: 'Success rate', value: k.successRate, fmt: formatPercent, delta: p.successRate ? k.successRate - p.successRate : null, points: true, spark: rate },
        { label: 'Average order', value: avg, fmt: money, delta: change(avg, prevAvg), spark: series.map((d) => (d.count ? d.gross / d.count : 0)) },
      ],
      series,
      refunded: k.refunded,
      top: [...byProduct.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 4),
      methods: [...byMethod.entries()].sort((a, b) => b[1] - a[1]),
      methodTotal: [...byMethod.values()].reduce((a, b) => a + b, 0),
      recent: [...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8),
    }
  }, [payments, days])

  if (error) return <p className="note bad">{error}</p>
  if (!data) {
    return (
      <div className="ov">
        <div className="ov-kpis">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="tile tile-skel" />
          ))}
        </div>
      </div>
    )
  }

  const topMax = Math.max(1, ...data.top.map(([, r]) => r.total))

  return (
    <div className="ov">
      <div className="ov-bar">
        <p className="ov-lede">
          <span className="live" aria-hidden="true" /> Live, sample data in test mode
        </p>
        <div className="ov-seg" role="radiogroup" aria-label="Period">
          {PERIODS.map((d) => (
            <button key={d} role="radio" aria-checked={days === d} onClick={() => setDays(d)}>
              {days === d && <motion.span layoutId="ov-seg-pill" className="ov-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span>{d} days</span>
            </button>
          ))}
        </div>
      </div>

      <div className="ov-kpis">
        {data.kpis.map((k, i) => (
          <Tile key={k.label} index={i} className="kpi">
            <span className="kpi-label">{k.label}</span>
            <span className="kpi-value num">
              <CountUp value={k.value} format={k.fmt} duration={900} />
            </span>
            <Delta value={k.delta} points={k.points} />
            <Spark values={k.spark} />
          </Tile>
        ))}
      </div>

      <div className="ov-main">
        <Tile index={4} className="ov-chart">
          <div className="tile-head">
            <div>
              <span className="kpi-label">Gross volume</span>
              <p className="tile-note">Daily, before {money(data.refunded)} in refunds</p>
            </div>
          </div>
          <RevenueChart key={days} points={data.series} />
        </Tile>

        <Tile index={5} className="ov-feed">
          <div className="tile-head">
            <span className="kpi-label">Latest payments</span>
            <Link to="/dashboard/payments" className="tile-link">
              See all
            </Link>
          </div>
          <ul className="feed">
            <AnimatePresence initial>
              {data.recent.map((p, i) => (
                <FeedRow key={p.id} p={p} i={i} onOpen={() => navigate(`/dashboard/payments?id=${p.id}`)} />
              ))}
            </AnimatePresence>
          </ul>
        </Tile>

        <Tile index={6} className="ov-top">
          <div className="tile-head">
            <span className="kpi-label">Top products</span>
          </div>
          <ul className="top-list">
            {data.top.map(([id, r], i) => (
              <li key={id}>
                <span className="top-thumb">
                  <ProductArt productId={id} accent={ACCENTS[id] ?? 'slate'} />
                </span>
                <span className="top-name">
                  {r.name}
                  <small>{r.qty} sold</small>
                </span>
                <span className="top-amt num">{money(r.total)}</span>
                <span className="top-bar">
                  <motion.i
                    key={`${id}-${days}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: r.total / topMax }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.3 + i * 0.08 }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </Tile>

        <Tile index={7} className="ov-methods">
          <div className="tile-head">
            <span className="kpi-label">How customers paid</span>
          </div>
          <div className="stack-bar" aria-hidden="true">
            {data.methods.map(([m, v], i) => (
              <motion.i
                key={`${m}-${days}`}
                className={`m${i % 4}`}
                initial={{ flexGrow: 0 }}
                animate={{ flexGrow: v }}
                transition={{ type: 'spring', stiffness: 90, damping: 18, delay: 0.3 + i * 0.06 }}
              />
            ))}
          </div>
          <ul className="method-list">
            {data.methods.map(([m, v], i) => (
              <li key={m}>
                <span className={`sw m${i % 4}`} aria-hidden="true" />
                <span className="method-name">{m}</span>
                <span className="method-share num">{Math.round((v / (data.methodTotal || 1)) * 100)}%</span>
                <span className="method-amt num">{money(v)}</span>
              </li>
            ))}
          </ul>
        </Tile>
      </div>
    </div>
  )
}

function Delta({ value, points }: { value: number | null; points?: boolean }) {
  if (value === null) return <span className="delta-chip flat">No earlier data</span>
  const up = value >= 0
  const text = points ? `${Math.abs(value * 100).toFixed(1)} pts` : `${Math.abs(value * 100).toFixed(0)}%`
  return (
    <span className={`delta-chip ${up ? 'up' : 'down'}`}>
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <path d={up ? 'M5 1.5 9 7.5H1z' : 'M5 8.5 1 2.5h8z'} />
      </svg>
      {text}
      <span className="sr-only">{up ? 'up' : 'down'} on the period before</span>
    </span>
  )
}

/** A tile that springs in and carries a soft spotlight under the pointer. */
function Tile({ className, index, children }: { className: string; index: number; children: ReactNode }) {
  const reduce = useReducedMotion()
  const onMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <motion.section
      className={`tile ${className}`}
      onPointerMove={onMove}
      initial={reduce ? false : { opacity: 0, y: 22, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24, delay: index * 0.05 }}
    >
      {children}
    </motion.section>
  )
}

function FeedRow({ p, i, onOpen }: { p: Payment; i: number; onOpen: () => void }) {
  const who = p.customerName ?? p.customerEmail ?? 'Guest'
  const initials = who
    .replace(/@.*/, '')
    .split(/[\s._-]+/)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('')
  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.2 + i * 0.05 }}
    >
      <button className="feed-row" onClick={onOpen}>
        <span className="feed-av" aria-hidden="true">
          {initials}
        </span>
        <span className="feed-who">
          <span className="feed-name">{who}</span>
          <small>{formatDate(p.createdAt)}</small>
        </span>
        <span className="feed-right">
          <span className="feed-amt num">{formatMoney(p.amountTotal, p.currency)}</span>
          <span className={`feed-status tone-${STATUS_TONES[p.status]}`}>{STATUS_LABELS[p.status]}</span>
        </span>
      </button>
    </motion.li>
  )
}

/** A tiny trend line, scaled to its own range. */
function Spark({ values }: { values: number[] }) {
  const w = 120
  const h = 32
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const d = values
    .map((v, i) => `${i ? 'L' : 'M'}${((i / Math.max(1, values.length - 1)) * w).toFixed(1)},${(h - 3 - ((v - min) / span) * (h - 6)).toFixed(1)}`)
    .join(' ')
  return (
    <svg className="kpi-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <motion.path
        d={d}
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.2, 0.9, 0.25, 1], delay: 0.25 }}
      />
    </svg>
  )
}
