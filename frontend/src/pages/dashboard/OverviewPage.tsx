import { AnimatePresence, motion } from 'motion/react'
import { useReducedMotion } from '../../lib/motion'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ProductArt } from '../../components/ProductArt'
import { RevenueChart, type ChartKind } from '../../components/dashboard/RevenueChart'
import { BadgeLink, CardStack, SLEEVE, STACK_CARDS, STACK_W, sleeveIn, splitMoney } from '../../components/dashboard/Flair'
import { Coin } from '../../components/dashboard/Coin'
import { CURRENCIES } from '../../lib/fx'
import { CoinLoader } from '../../components/Spinner'
import { ExpandIcon, ListIcon, SwapIcon, UndoIcon, XIcon } from '../../components/Icons'
import { Flow } from '../../components/motion/Flow'
import { STATUS_LABELS, STATUS_TONES } from '../../components/StatusBadge'
import { change, dailySeries, hasFullPreviousPeriod, inRange, isPaid, kpis } from '../../lib/dashboard'
import { useDashboardData } from '../../lib/DashboardData'
import { brandName, formatDate } from '../../lib/format'
import { formatMoney } from '../../lib/money'
import type { Payment } from '../../lib/types'
import { ACCENTS } from '../../lib/accents'
import { useDisplayMoney, useSettings } from '../../lib/settings'

const PERIODS = [7, 14, 30] as const
type Period = (typeof PERIODS)[number]
const DAY = 86_400_000


/**
 * The dashboard's front page. A row of key figures with their trend, the volume chart,
 * a live feed of payments, top products and how customers paid. Switching the period
 * re-counts every figure from where it was.
 */
export function OverviewPage() {
  const { payments, error } = useDashboardData()
  const navigate = useNavigate()
  const { settings } = useSettings()
  const dm = useDisplayMoney()
  const money = dm.text
  // Opens on the period chosen in Settings; the switch on the page still works for this visit.
  const [days, setDays] = useState<Period>(() => settings.period)
  // Changing the setting (Settings opens on top of Overview) switches the page straight away.
  useEffect(() => setDays(settings.period), [settings.period])
  const [chartBig, setChartBig] = useState(false)
  const [chartKind, setChartKind] = useState<ChartKind>('bars')
  const closeChart = useCallback(() => setChartBig(false), [])
  const moneyRef = useRef<HTMLParagraphElement>(null)
  const invRef = useRef<HTMLSpanElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const ready = payments !== null
  useWalletInversion(moneyRef, invRef, artRef, ready, days)

  const data = useMemo(() => {
    if (!payments) return null
    const now = inRange(payments, days)
    const before = inRange(payments, days, days)
    const k = kpis(now)
    const p = kpis(before)
    const series = dailySeries(payments, days)
    const avg = k.succeeded ? k.gross / k.succeeded : 0
    const prevAvg = p.succeeded ? p.gross / p.succeeded : 0
    // Only compare with the period before when the data covers all of it
    const fair = hasFullPreviousPeriod(payments, days)
    const vs = (cur: number, prev: number) => (fair ? change(cur, prev) : null)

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
        { label: 'Net collected', value: k.net, kind: 'money' as const, delta: vs(k.net, p.net), spark: series.map((d) => d.gross) },
        { label: 'Payments', value: now.length, kind: 'count' as const, delta: vs(now.length, before.length), spark: series.map((d) => d.count) },
        { label: 'Success rate', value: k.successRate, kind: 'percent' as const, delta: fair && p.successRate ? k.successRate - p.successRate : null, points: true, spark: rate },
        { label: 'Average order', value: avg, kind: 'money' as const, delta: vs(avg, prevAvg), spark: series.map((d) => (d.count ? d.gross / d.count : 0)) },
      ],
      series,
      net: k.net,
      netDelta: vs(k.net, p.net),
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
        <CoinLoader text="Counting your payments" />
      </div>
    )
  }

  const topMax = Math.max(1, ...data.top.map(([, r]) => r.total))

  return (
    <div className="ov">
      <div className="ov-heroes">
        <Tile index={0} className="ov-hero">
          <div className="ov-hero-top">
            <span className="ov-lede">
              <span className="live" aria-hidden="true" /> Collected, last {days} days
            </span>
            <div className="ov-seg" role="radiogroup" aria-label="Period">
              {PERIODS.map((d) => (
                <button key={d} role="radio" aria-checked={days === d} onClick={() => setDays(d)}>
                  {days === d && <motion.span layoutId="ov-seg-pill" className="ov-seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span>{d}d</span>
                </button>
              ))}
            </div>
          </div>
          <div className="ov-hero-body">
            <div className="ov-hero-copy">
              <p className="ov-money num" ref={moneyRef}>
                <span className="ov-money-ink">
                  <Flow value={dm.cents(data.net)} currency={dm.code} locale={dm.locale} cents />
                </span>
                {/* The same figure in cream, shown only where it sits over the dark wallet,
                    so every digit and the cents stay readable right to the wallet's edge. */}
                <span className="ov-money-inv" aria-hidden="true" ref={invRef}>
                  <Flow value={dm.cents(data.net)} currency={dm.code} locale={dm.locale} cents />
                </span>
              </p>
              <Delta value={data.netDelta} />
              <p className="ov-hero-note">
                After {money(data.refunded)} in refunds. Sample data, test mode.
                {dm.converted && ' Converted from USD at sample rates.'}
              </p>
            </div>
            <motion.div
              ref={artRef}
              className="ov-hero-art"
              initial={{ opacity: 0, y: 24, rotate: -4 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.25 }}
            >
              <CardStack />
            </motion.div>
          </div>
          <nav className="ov-actions" aria-label="Quick actions">
            <BadgeLink to="/dashboard/payments" label="Payments" tone="ember">
              <ListIcon width={22} height={22} />
            </BadgeLink>
            <BadgeLink to="/dashboard/payments?status=paid" label="Refund" tone="glow">
              <UndoIcon width={22} height={22} />
            </BadgeLink>
            <BadgeLink to="/dashboard/convert" label="Convert" tone="ink">
              <SwapIcon width={22} height={22} />
            </BadgeLink>
          </nav>
        </Tile>

        {data.top[0] && (
          <Tile index={1} className="ov-best">
            <span className="ov-best-label">Best seller</span>
            <p className="ov-best-name">{data.top[0][1].name}</p>
            <p className="ov-best-money num">{splitMoney(money(data.top[0][1].total))}</p>
            <p className="ov-best-note">{data.top[0][1].qty} sold in {days} days</p>
            <Link to={`/dashboard/payments?q=${encodeURIComponent(data.top[0][1].name)}`} className="ov-best-btn">
              See its payments
            </Link>
            <motion.div
              className="ov-best-art"
              initial={{ opacity: 0, x: 30, rotate: 8 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 110, damping: 14, delay: 0.35 }}
            >
              <ProductArt productId={data.top[0][0]} accent={ACCENTS[data.top[0][0]] ?? 'slate'} bare />
            </motion.div>
          </Tile>
        )}
      </div>

      <section className="ov-fx" aria-labelledby="fx-title">
        <div className="ov-fx-head">
          <h2 id="fx-title" className="tile-title">Collected, in three currencies</h2>
          <p className="tile-note">Shown at sample rates for the demo</p>
        </div>
        <div className="ov-fx-row">
          {CURRENCIES.map((c, i) => (
            <Tile key={c.code} index={i + 2} className={`fx fx-${c.tone}`}>
              <div className="fx-top">
                <span className="fx-code">{c.code}</span>
                <span className="fx-name">{c.name}</span>
              </div>
              <p className="fx-money num">
                <Flow value={data.net * c.rate} currency={c.code} locale={c.locale} cents />
              </p>
              <p className="fx-rate">{c.rate === 1 ? 'What Lumora charges in' : `1 USD = ${c.rate} ${c.code}`}</p>
              <motion.div
                className="fx-coin"
                initial={{ opacity: 0, rotate: -40, y: 30 }}
                animate={{ opacity: 1, rotate: 0, y: 0 }}
                transition={{ type: 'spring', stiffness: 110, damping: 12, delay: 0.3 + i * 0.1 }}
              >
                <Coin metal={c.metal} sign={c.sign} id={`coin-${c.code}`} />
              </motion.div>
            </Tile>
          ))}
        </div>
      </section>

      <div className="ov-kpis">
        {data.kpis.slice(1).map((k, i) => (
          <Tile key={k.label} index={i + 5} className="kpi">
            <span className="kpi-label">{k.label}</span>
            <span className="kpi-value num">
              {k.kind === 'money' ? (
                <Flow value={dm.cents(k.value)} currency={dm.code} locale={dm.locale} cents />
              ) : (
                <Flow value={k.value} kind={k.kind} cents />
              )}
            </span>
            <Delta value={k.delta} points={k.points} />
            <Spark values={k.spark} />
          </Tile>
        ))}
      </div>

      <div className="ov-main">
        <Tile index={8} className="ov-chart">
          {chartBig ? (
            <div className="ov-chart-hold" aria-hidden="true" />
          ) : (
            <motion.div layoutId="ov-chart-card" className="ov-chart-card" transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
              <div className="tile-head">
                <div>
                  <h2 className="tile-title">Gross volume</h2>
                  <p className="tile-note">Daily, before refunds</p>
                </div>
                <button type="button" className="ov-expand" onClick={() => setChartBig(true)} aria-label="Open the volume chart full screen" data-tip="Full screen">
                  <ExpandIcon width={17} height={17} />
                </button>
              </div>
              <RevenueChart key={days} points={data.series} kind={chartKind} onKind={setChartKind} />
            </motion.div>
          )}
        </Tile>

        <Tile index={9} className="ov-feed">
          <div className="tile-head">
            <h2 className="tile-title">Latest payments</h2>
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

        <Tile index={10} className="ov-top">
          <div className="tile-head">
            <h2 className="tile-title">Top products</h2>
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

        <Tile index={11} className="ov-methods">
          <div className="tile-head">
            <h2 className="tile-title">How customers paid</h2>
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

      <AnimatePresence>
        {chartBig && (
          <ChartFull onClose={closeChart} days={days}>
            <RevenueChart key={`big-${days}`} points={data.series} height={440} kind={chartKind} onKind={setChartKind} />
          </ChartFull>
        )}
      </AnimatePresence>
    </div>
  )
}

function ChartFull({ onClose, days, children }: { onClose: () => void; days: number; children: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      back?.focus()
    }
  }, [onClose])
  return (
    <div className="ov-full" role="dialog" aria-modal="true" aria-labelledby="ov-full-title">
      <motion.div className="ov-full-back" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div layoutId="ov-chart-card" className="ov-chart-card ov-full-card" transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
        <div className="tile-head">
          <div>
            <h2 id="ov-full-title" className="tile-title">Gross volume</h2>
            <p className="tile-note">Daily, before refunds, last {days} days</p>
          </div>
          <button ref={closeRef} type="button" className="ov-expand" onClick={onClose} aria-label="Close the full screen chart" data-tip="Close">
            <XIcon width={18} height={18} />
          </button>
        </div>
        {children}
      </motion.div>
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
          <span className="feed-name" data-tip-clip>{who}</span>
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

/**
 * Smart inversion for the hero amount. A second copy of the amount sits exactly on the first,
 * in the other brand colour, and shows only where the normal colour would be hard to read:
 *  - light mode: ink on the page and on the orange, peach and cream cards; cream over the dark
 *    wallet sleeve (ink 1.0 to 1.4:1 there, cream 12.5 to 17.7:1).
 *  - dark mode: cream on the dark card and the sleeve; ink over the visible part of the light
 *    cards (cream only 1.3 to 2.9:1 there, ink 6 to 13.6:1).
 * The shapes come from the wallet's own drawing and its live position, so the edges follow the
 * wallet as it springs in, floats, tilts or resizes, and the digits as they spin.
 */
function useWalletInversion(
  moneyRef: React.RefObject<HTMLElement | null>,
  invRef: React.RefObject<HTMLElement | null>,
  artRef: React.RefObject<HTMLElement | null>,
  ready: boolean,
  days: number,
) {
  useEffect(() => {
    const money = moneyRef.current
    const inv = invRef.current
    const art = artRef.current
    if (!ready || !money || !inv || !art) return
    let last = ''
    const place = () => {
      const svg = art.querySelector('svg')
      if (!svg) return
      const r = svg.getBoundingClientRect()
      const m = inv.getBoundingClientRect()
      if (!r.width || !m.width) return
      // Nothing overlaps: no copy at all.
      if (r.right <= m.left || r.left >= m.right || r.bottom <= m.top || r.top >= m.bottom) {
        if (last !== 'none') {
          inv.style.clipPath = 'inset(100%)'
          inv.style.maskImage = inv.style.webkitMaskImage = ''
          last = 'none'
        }
        return
      }
      const s = r.width / STACK_W
      const dx = r.left - m.left
      const dy = r.top - m.top
      const dark = document.documentElement.dataset.theme === 'dark'
      if (!dark) {
        const key = `l${s.toFixed(3)}${dx.toFixed(1)}${dy.toFixed(1)}`
        if (key === last) return
        inv.style.maskImage = inv.style.webkitMaskImage = ''
        inv.style.clipPath = `path("${sleeveIn(s, dx, dy)}")`
        last = key
        return
      }
      // Dark mode: the cards as they float right now, minus the sleeve in front of them.
      const lifts = [...svg.querySelectorAll<SVGGElement>('.cs-card')].map((g) => {
        const t = getComputedStyle(g).transform
        return t && t !== 'none' ? t : 'matrix(1,0,0,1,0,0)'
      })
      const key = `d${s.toFixed(3)}${dx.toFixed(1)}${dy.toFixed(1)}${lifts.join('')}`
      if (key === last) return
      const W = Math.ceil(m.width)
      const H = Math.ceil(m.height)
      const cards = STACK_CARDS.map((c, i) => `<g transform="${lifts[i]}"><rect ${c} fill="#000"/></g>`).join('')
      const svgText =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
        `<g transform="matrix(${s},0,0,${s},${dx},${dy})">` +
        `<mask id="k" maskUnits="userSpaceOnUse" x="-9999" y="-9999" width="19999" height="19999">` +
        `<rect x="-9999" y="-9999" width="19999" height="19999" fill="#fff"/><path d="${SLEEVE}" fill="#000"/></mask>` +
        `<g mask="url(#k)">${cards}</g></g></svg>`
      const url = `url("data:image/svg+xml,${encodeURIComponent(svgText)}")`
      inv.style.clipPath = 'none'
      inv.style.maskImage = inv.style.webkitMaskImage = url
      last = key
    }
    let raf = 0
    const loop = () => {
      place()
      raf = requestAnimationFrame(loop)
    }
    // The wallet springs in and the cards float, so the shapes are followed every frame while
    // the hero is on screen; a frame where nothing moved costs one comparison.
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([e]) => {
            cancelAnimationFrame(raf)
            if (e.isIntersecting) raf = requestAnimationFrame(loop)
          })
        : null
    if (io) io.observe(money)
    else place()
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
    }
  }, [moneyRef, invRef, artRef, ready, days])
}
