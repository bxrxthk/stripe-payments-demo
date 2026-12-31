import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ProductArt } from '../../components/ProductArt'
import { StatusBreakdown } from '../../components/dashboard/StatusBreakdown'
import { CountUp } from '../../components/motion/CountUp'
import { STATUS_LABELS, STATUS_TONES } from '../../components/StatusBadge'
import { change, dailySeries, inRange, isPaid, kpis } from '../../lib/dashboard'
import { useDashboardData } from '../../lib/DashboardData'
import { formatDate, formatPercent } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import type { Payment } from '../../lib/types'

const DAYS = 14
const ACCENTS: Record<string, string> = {
  'desk-lamp': 'amber',
  'notebook-set': 'sage',
  'wireless-charger': 'slate',
  'ceramic-mug': 'clay',
  'desk-mat': 'ocean',
  'plant-pot': 'moss',
}
const money = (n: number) => formatMoney(Math.round(n))

/**
 * The dashboard's front page: a bento of live tiles. Figures count up, the chart draws,
 * the ring fills and the feed deals in, then everything holds still so it can be read.
 */
export function OverviewPage() {
  const { payments, error } = useDashboardData()
  const navigate = useNavigate()
  const data = useMemo(() => {
    if (!payments) return null
    const now = inRange(payments, DAYS)
    const before = inRange(payments, DAYS, DAYS)
    const k = kpis(now)
    const prev = kpis(before)
    const series = dailySeries(payments, DAYS)
    const byProduct = new Map<string, { name: string; total: number; qty: number }>()
    for (const p of now.filter(isPaid)) {
      for (const i of p.items) {
        const row = byProduct.get(i.productId) ?? { name: i.name, total: 0, qty: 0 }
        row.total += i.unitAmount * i.quantity
        row.qty += i.quantity
        byProduct.set(i.productId, row)
      }
    }
    const top = [...byProduct.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 4)
    const recent = [...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 7)
    return { now, k, delta: change(k.gross, prev.gross), series, top, recent }
  }, [payments])

  if (error) return <p className="note bad">{error}</p>
  if (!data) {
    return (
      <div className="bento">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`tile tile-skel t${i + 1}`} />
        ))}
      </div>
    )
  }

  const { k, delta, series, top, recent, now } = data
  const topMax = Math.max(1, ...top.map(([, r]) => r.total))
  const countMax = Math.max(1, ...series.map((p) => p.count))

  return (
    <div className="bento">
      <Tile className="t1" index={0}>
        <div className="tile-label">Collected, last {DAYS} days</div>
        <div className="tile-hero num">
          <CountUp value={k.net} format={money} duration={1200} />
        </div>
        <div className="tile-sub">
          {delta !== null && (
            <span className={`delta ${delta >= 0 ? 'up' : 'down'}`}>
              {delta >= 0 ? '▲' : '▼'} {Math.abs(delta * 100).toFixed(0)}%
            </span>
          )}{' '}
          on the {DAYS} days before, after {money(k.refunded)} in refunds
        </div>
        <AreaSpark values={series.map((p) => p.gross)} />
      </Tile>

      <Tile className="t2" index={1}>
        <div className="tile-label">Payments that went through</div>
        <Ring value={k.successRate} />
        <div className="tile-sub center">
          {k.succeeded} paid, {k.failed} failed or cancelled
        </div>
      </Tile>

      <Tile className="t3 tile-feed" index={2}>
        <div className="tile-label">
          <span className="live" aria-hidden="true" /> Latest payments
          <Link to="/dashboard/payments" className="tile-link">
            See all
          </Link>
        </div>
        <ul className="feed">
          <AnimatePresence initial={true}>
            {recent.map((p, i) => (
              <FeedRow key={p.id} p={p} i={i} onOpen={() => navigate(`/dashboard/payments?id=${p.id}`)} />
            ))}
          </AnimatePresence>
        </ul>
      </Tile>

      <Tile className="t4" index={3}>
        <div className="tile-label">Payments per day</div>
        <div className="tile-hero sm num">
          <CountUp value={now.length} format={(n) => String(Math.round(n))} />
        </div>
        <div className="mini-bars" aria-hidden="true">
          {series.map((p, i) => (
            <motion.i
              key={i}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ type: 'spring', stiffness: 180, damping: 18, delay: 0.3 + i * 0.03 }}
              style={{ height: `${Math.max(6, (p.count / countMax) * 100)}%` }}
            />
          ))}
        </div>
      </Tile>

      <Tile className="t5" index={4}>
        <div className="tile-label">Top products</div>
        <ul className="top-list">
          {top.map(([id, r], i) => (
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
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: r.total / topMax }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.35 + i * 0.08 }}
                />
              </span>
            </li>
          ))}
        </ul>
      </Tile>

      <Tile className="t6" index={5}>
        <div className="tile-label">How payments ended</div>
        <StatusBreakdown payments={now} onSelect={(s) => navigate(`/dashboard/payments?status=${s}`)} />
      </Tile>
    </div>
  )
}

/** A bento tile that springs in and carries a soft spotlight under the pointer. */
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
      initial={reduce ? false : { opacity: 0, y: 28, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24, delay: index * 0.07 }}
      whileHover={reduce ? undefined : { y: -3 }}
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
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.25 + i * 0.06 }}
    >
      <button className="feed-row" onClick={onOpen}>
        <span className="feed-av" aria-hidden="true">
          {initials}
        </span>
        <span className="feed-who">
          <span className="feed-name">{who}</span>
          <small>{formatDate(p.createdAt)}</small>
        </span>
        <span className={`feed-status tone-${STATUS_TONES[p.status]}`}>{STATUS_LABELS[p.status]}</span>
        <span className="feed-amt num">{formatMoney(p.amountTotal, p.currency)}</span>
      </button>
    </motion.li>
  )
}

/** Success rate as a ring that fills once. */
function Ring({ value }: { value: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className="ring">
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb070" />
            <stop offset="1" stopColor="#ff5a1f" />
          </linearGradient>
        </defs>
        <circle cx="64" cy="64" r={r} className="ring-track" />
        <motion.circle
          cx="64"
          cy="64"
          r={r}
          className="ring-fill"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value) }}
          transition={{ duration: 1.4, ease: [0.2, 0.9, 0.25, 1], delay: 0.3 }}
        />
      </svg>
      <span className="ring-value num">
        <CountUp value={value} format={formatPercent} duration={1400} />
      </span>
    </div>
  )
}

/** A small area chart drawn at the width it has. */
function AreaSpark({ values }: { values: number[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(400)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(Math.max(160, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const h = 120
  const max = Math.max(1, ...values)
  const pts = values.map((v, i) => [values.length === 1 ? w / 2 : (i / (values.length - 1)) * w, h - 8 - (v / max) * (h - 20)])
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${w},${h} L0,${h} Z`
  const last = pts[pts.length - 1]
  return (
    <div className="spark" ref={ref} aria-hidden="true">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff5a1f" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={area}
          fill="url(#spark-fill)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.6 }}
        />
        <motion.path
          d={line}
          className="spark-line"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.6, ease: [0.2, 0.9, 0.25, 1], delay: 0.2 }}
        />
        {last && (
          <>
            <circle cx={last[0]} cy={last[1]} r="9" className="live-ping" />
            <circle cx={last[0]} cy={last[1]} r="4.5" className="live-core" />
          </>
        )}
      </svg>
    </div>
  )
}
