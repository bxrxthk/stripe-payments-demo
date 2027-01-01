import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useReducedMotion } from '../../lib/motion'
import { useDashboardData } from '../../lib/DashboardData'
import { CURRENCIES, ccy, fmt, rateOf, showRate, type Ccy } from '../../lib/fx'
import { Coin } from '../../components/dashboard/Coin'
import { SCALLOP } from '../../components/dashboard/Flair'
import { Flow, RollNumber, rollUnits, slotsFor } from '../../components/motion/Flow'
import { CheckIcon, ChevronDownIcon, InfoIcon, SwapIcon } from '../../components/Icons'
import { CoinLoader } from '../../components/Spinner'
import { cleanAmount } from '../../lib/amountInput'
import { useFitText } from '../../lib/useFitText'

const HOLD_MS = 1200
const STEPS = [25, 50, 75, 100] as const
/** Where a share sits on the slider: the thumb's centre runs from 4px to the track's end less 4px. */
export const stepAt = (p: number) => `calc(4px + (100% - 8px) * ${p / 100})`

interface Done {
  id: number
  from: Ccy
  to: Ccy
  fromCents: number
  toCents: number
  at: Date
}

/** Turn what was typed into cents. "12.5" -> 1250. */
const toCents = (typed: string) => {
  const n = Number.parseFloat(typed)
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}
/** Cents back to something you could have typed: 1250 -> "12.50", 1200 -> "12". */
/**
 * Both amounts from the one that was typed. The typed side is kept to the cent; the other is
 * worked out at the rate and rounded to the cent, so "receive 2,000 INR" arrives as 2,000.00.
 */
export function sides(fixed: 'from' | 'to', cents: number, rate: number) {
  if (fixed === 'to') return { fromCents: cents > 0 ? Math.max(1, Math.round(cents / rate)) : 0, toCentsOut: cents }
  return { fromCents: cents, toCentsOut: Math.round(cents * rate) }
}

const toTyped = (cents: number) => {
  const s = (cents / 100).toFixed(2)
  return s.endsWith('.00') ? s.slice(0, -3) : s
}

function CoinBadge({ code, size = 40 }: { code: Ccy; size?: number }) {
  const c = ccy(code)
  return (
    <span className="cv-coin" style={{ width: size, height: size }} aria-hidden="true">
      <Coin metal={c.metal} sign={c.sign} id={`cv-${code}-${size}`} />
    </span>
  )
}

/** The currency picker: a pill that opens a small menu of the three currencies, each with its coin,
 * name and a tick on the current one. Keyboard: arrows, Home, End, a letter, Enter or Space, Escape. */
function CcyPicker({ value, onChange, label }: { value: Ccy; onChange: (c: Ccy) => void; label: string }) {
  const id = useId()
  const reduce = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const wrap = useRef<HTMLDivElement>(null)
  const face = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    if (!open) return
    list.current?.focus()
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  const show = () => {
    setActive(Math.max(0, CURRENCIES.findIndex((c) => c.code === value)))
    setOpen(true)
  }
  const hide = (refocus = true) => {
    setOpen(false)
    if (refocus) face.current?.focus()
  }
  const choose = (i: number) => {
    if (CURRENCIES[i].code !== value) onChange(CURRENCIES[i].code)
    hide()
  }
  const keys = (e: KeyboardEvent) => {
    const last = CURRENCIES.length - 1
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActive((i) => Math.min(last, i + 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActive((i) => Math.max(0, i - 1))
        break
      case 'Home':
        e.preventDefault()
        setActive(0)
        break
      case 'End':
        e.preventDefault()
        setActive(last)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        choose(active)
        break
      case 'Escape':
        e.preventDefault()
        hide()
        break
      case 'Tab':
        hide(false)
        break
      default:
        if (e.key.length === 1) {
          const i = CURRENCIES.findIndex((c) => c.code.toLowerCase().startsWith(e.key.toLowerCase()))
          if (i >= 0) setActive(i)
        }
    }
  }
  return (
    <div className={`cv-pill ${open ? 'is-open' : ''}`} ref={wrap}>
      <button
        type="button"
        ref={face}
        className="cv-pill-face"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}, ${ccy(value).name}`}
        onClick={() => (open ? hide() : show())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            show()
          }
        }}
      >
        {value}
        <ChevronDownIcon width={16} height={16} aria-hidden="true" />
      </button>
      <MenuPresence>
        {open && (
          <motion.ul
            key="menu"
            ref={list}
            className="cv-menu"
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            aria-activedescendant={`${id}-${active}`}
            onKeyDown={keys}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.95 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97, transition: { duration: 0.13 } }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 480, damping: 32 }}
          >
            {CURRENCIES.map((c, i) => (
              <li
                key={c.code}
                id={`${id}-${i}`}
                role="option"
                aria-selected={c.code === value}
                className={i === active ? 'active' : ''}
                onPointerMove={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
              >
                <CoinBadge code={c.code} size={32} />
                <span className="cv-menu-text">
                  <b>{c.code}</b>
                  <small>{c.name}</small>
                </span>
                {c.code === value && <CheckIcon className="cv-menu-tick" width={18} height={18} aria-hidden="true" />}
              </li>
            ))}
          </motion.ul>
        )}
      </MenuPresence>
    </div>
  )
}

const MenuPresence = import.meta.env.MODE === 'test' ? ({ children }: { children: ReactNode }) => <>{children}</> : AnimatePresence

export function ConvertPage() {
  const { payments, error } = useDashboardData()
  const reduce = useReducedMotion()
  const [from, setFrom] = useState<Ccy>('USD')
  const [to, setTo] = useState<Ccy>('INR')
  const [typed, setTyped] = useState('')
  // Which amount was typed and stays exactly as typed: what you send, or what arrives. The other
  // one is worked out at the sample rate and rounded to the cent.
  const [fixed, setFixed] = useState<'from' | 'to'>('from')
  const [flips, setFlips] = useState(0)
  const [holding, setHolding] = useState(false)
  const [done, setDone] = useState<Done[]>([])
  const [justDone, setJustDone] = useState<Done | null>(null)
  const holdTimer = useRef<number | null>(null)
  const nextId = useRef(1)

  // What the store has collected, in USD cents, less what was converted out of USD here.
  const collectedUsd = useMemo(() => {
    if (!payments) return 0
    return payments
      .filter((p) => p.status === 'SUCCEEDED' || p.status === 'PARTIALLY_REFUNDED' || p.status === 'REFUNDED')
      .reduce((sum, p) => sum + p.amountTotal - p.amountRefunded, 0)
  }, [payments])

  // Balances per currency: start with everything in USD, then apply this session's conversions.
  const balances = useMemo(() => {
    const b: Record<Ccy, number> = { USD: collectedUsd, EUR: 0, INR: 0 }
    for (const d of done) {
      b[d.from] -= d.fromCents
      b[d.to] += d.toCents
    }
    return b
  }, [collectedUsd, done])

  const rate = rateOf(from, to)
  const { fromCents, toCentsOut } = sides(fixed, toCents(typed), rate)
  const balance = balances[from]
  const pct = balance > 0 ? Math.min(100, Math.round((fromCents / balance) * 100)) : 0
  const over = fromCents > balance
  const canConvert = fromCents > 0 && !over
  const outText = toCentsOut > 0 ? new Intl.NumberFormat(ccy(to).locale, { minimumFractionDigits: toCentsOut % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(toCentsOut / 100) : '0'
  // What each box shows: the typed text on the fixed side, the worked-out amount on the other.
  const sendText = fixed === 'from' ? typed : fromCents > 0 ? toTyped(fromCents) : ''
  const getTyped = fixed === 'to' ? typed : toCentsOut > 0 ? toTyped(toCentsOut) : ''
  const [editingGet, setEditingGet] = useState(false)
  const sendRef = useRef<HTMLInputElement>(null)
  const getRef = useRef<HTMLOutputElement>(null)
  const getInputRef = useRef<HTMLInputElement>(null)
  // Both amounts stay whole as digits are added: they shrink, never below a readable size (16px
  // for the boxes you type in, so phones don't zoom), then take a line of their own.
  const sendFit = useFitText(sendRef, sendText || '0', 16)
  const getFit = useFitText(editingGet ? getInputRef : getRef, editingGet ? getTyped || '0' : outText, 16)
  // On a phone the number pad slides up over the page: bring both amounts into view above it.
  const keepInView = () => {
    if (!window.matchMedia?.('(pointer: coarse)').matches) return
    window.setTimeout(() => {
      document.querySelector('.cv-cards')?.scrollIntoView?.({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
    }, 320)
  }

  useEffect(() => () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current)
  }, [])

  const onType = (v: string) => {
    setJustDone(null)
    setFixed('from')
    setTyped(cleanAmount(v))
  }
  const onTypeGet = (v: string) => {
    setJustDone(null)
    setFixed('to')
    setTyped(cleanAmount(v))
  }

  const swap = () => {
    setFlips((n) => n + 1)
    setFrom(to)
    setTo(from)
    // The amount you typed moves with its currency and stays exact on its new side.
    setFixed((f) => (f === 'from' ? 'to' : 'from'))
    setJustDone(null)
  }

  const pickFrom = (c: Ccy) => {
    if (c === to) setTo(from)
    setFrom(c)
    setJustDone(null)
  }
  const pickTo = (c: Ccy) => {
    if (c === from) setFrom(to)
    setTo(c)
    setJustDone(null)
  }

  const setPct = (p: number) => {
    setJustDone(null)
    setFixed('from')
    setTyped(p <= 0 ? '' : toTyped(Math.floor((balance * p) / 100)))
  }

  const confirm = () => {
    const d: Done = { id: nextId.current++, from, to, fromCents, toCents: toCentsOut, at: new Date() }
    setDone((list) => [d, ...list].slice(0, 6))
    setJustDone(d)
    setTyped('')
    setFixed('from')
    setHolding(false)
  }

  const startHold = () => {
    if (!canConvert || holding) return
    setHolding(true)
    holdTimer.current = window.setTimeout(confirm, reduce ? 300 : HOLD_MS)
  }
  const stopHold = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current)
    holdTimer.current = null
    setHolding(false)
  }
  const onHoldKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault()
      startHold()
    }
  }
  const onHoldKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') stopHold()
  }

  if (error) return <p className="note bad">{error}</p>
  if (!payments) return <CoinLoader text="Counting your balance" />

  const holdLabel = over ? `More than your ${from} balance` : fromCents > 0 ? 'Hold to convert' : 'Enter an amount'

  return (
    <div className="cv">
      <section className="cv-main" aria-labelledby="cv-title">
        <h2 id="cv-title" className="sr-only">
          Convert between currencies
        </h2>

        <div className="cv-cards">
          <motion.div
            className="cv-card"
            key={`from-${flips}`}
            initial={flips && !reduce ? { y: 60, opacity: 0.3 } : false}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          >
            <div className="cv-row">
              <CoinBadge code={from} />
              <label className={`cv-amount ${sendFit.long ? 'is-long' : ''}`} style={{ '--u': Math.max(1, sendText.length - (sendText.includes('.') ? 0.58 : 0)) } as CSSProperties}>
                <span className="sr-only">Amount in {ccy(from).name}</span>
                <input
                  ref={sendRef}
                  type="text"
                  inputMode="decimal"
                  enterKeyHint="done"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="0"
                  value={sendText}
                  onChange={(e) => onType(e.target.value)}
                  onFocus={keepInView}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                  }}
                  style={sendFit.size ? { fontSize: sendFit.size } : undefined}
                  aria-invalid={over}
                  aria-describedby="cv-from-balance"
                />
              </label>
              <CcyPicker value={from} onChange={pickFrom} label="Convert from" />
            </div>
            <div className="cv-sub">
              <span>{from === 'USD' ? 'You send' : `About ${fmt(fromCents / ccy(from).rate, 'USD')}`}</span>
              <button type="button" className={`cv-bal ${over ? 'is-over' : ''}`} id="cv-from-balance" onClick={() => setPct(100)}>
                Balance {fmt(balance, from)}
              </button>
            </div>
          </motion.div>

          <motion.button
            type="button"
            className="cv-flip"
            style={{ clipPath: SCALLOP }}
            onClick={swap}
            aria-label={`Swap: convert ${to} to ${from} instead`}
            data-tip="Swap currencies"
            animate={{ rotate: flips * 180 }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 16 }}
            whileTap={{ scale: 0.88 }}
          >
            <SwapIcon width={22} height={22} />
          </motion.button>

          <motion.div
            className="cv-card"
            key={`to-${flips}`}
            initial={flips && !reduce ? { y: -60, opacity: 0.3 } : false}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          >
            <div className="cv-row">
              <CoinBadge code={to} />
              <div className={`cv-amount cv-get ${getFit.long ? 'is-long' : ''} ${editingGet ? 'is-editing' : ''}`}>
                <output
                  ref={getRef}
                  className="cv-out"
                  style={{ '--u': rollUnits(slotsFor(toCentsOut / 100, ccy(to).locale, { minimumFractionDigits: toCentsOut % 100 ? 2 : 0, maximumFractionDigits: 2 }), false), ...(getFit.size && !editingGet ? { fontSize: getFit.size } : {}) } as CSSProperties}
                  aria-live="polite"
                  aria-label={`You get, in ${ccy(to).name}`}
                >
                  <span className="sr-only">{toCentsOut > 0 ? toTyped(toCentsOut) : '0'}</span>
                  <RollNumber
                    value={toCentsOut / 100}
                    locale={ccy(to).locale}
                    format={{ minimumFractionDigits: toCentsOut % 100 ? 2 : 0, maximumFractionDigits: 2 }}
                  />
                </output>
                {/* Tap the amount you get to type it instead: it then stays exact, and the
                    amount you send is worked out from it. */}
                <input
                  ref={getInputRef}
                  className="cv-get-input"
                  type="text"
                  inputMode="decimal"
                  enterKeyHint="done"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="0"
                  aria-label={`Amount to receive in ${ccy(to).name}`}
                  value={getTyped}
                  onChange={(e) => onTypeGet(e.target.value)}
                  onFocus={() => {
                    setEditingGet(true)
                    keepInView()
                  }}
                  onBlur={() => setEditingGet(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur()
                  }}
                  style={getFit.size ? { fontSize: getFit.size } : undefined}
                />
              </div>
              <CcyPicker value={to} onChange={pickTo} label="Convert to" />
            </div>
            <div className="cv-sub">
              <span>{to === 'USD' ? 'You get' : `About ${fmt(toCentsOut / ccy(to).rate, 'USD')}`}</span>
              <span className="cv-bal is-quiet">{balances[to] > 0 ? `Balance ${fmt(balances[to], to)}` : 'No balance yet'}</span>
            </div>
          </motion.div>
        </div>

        <div className="cv-rate">
          <span className="cv-rate-chip">
            1 {from} <SwapIcon width={14} height={14} /> {showRate(rate)} {to}
          </span>
          <span
            className="cv-sample"
            tabIndex={0}
            data-tip="A made-up rate for this demo"
            data-tip-sub="No live prices, no money moves"
            data-tip-touch
          >
            <InfoIcon width={14} height={14} /> Sample rate
          </span>
        </div>

        <div className="cv-slide">
          <div className="cv-slide-top">
            <span>
              Convert <strong>{pct}%</strong> of your {from}
            </span>
            <button type="button" className="cv-max" onClick={() => setPct(100)} disabled={balance <= 0}>
              Max
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={pct}
            onChange={(e) => setPct(Number(e.target.value))}
            disabled={balance <= 0}
            aria-label={`Share of your ${from} balance to convert`}
            style={{ ['--pct' as string]: `${pct}%` }}
          />
          <div className="cv-steps" aria-hidden="true">
            {STEPS.map((p) => (
              <button
                type="button"
                key={p}
                tabIndex={-1}
                onClick={() => setPct(p)}
                className={`${pct === p ? 'is-on' : ''} ${p === 100 ? 'is-end' : ''}`}
                style={{ left: stepAt(p) }}
              >
                <span>{p}%</span>
              </button>
            ))}
          </div>
        </div>

        <div className="cv-go">
          <div className="cv-fee">
            <span>
              <CheckIcon width={15} height={15} /> No fee
            </span>
            <small>Arrives at once in this demo</small>
          </div>
          <button
            type="button"
            className={`cv-hold ${holding ? 'is-holding' : ''}`}
            disabled={!canConvert}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              startHold()
            }}
            onPointerUp={stopHold}
            onPointerCancel={stopHold}
            onKeyDown={onHoldKey}
            onKeyUp={onHoldKeyUp}
            onContextMenu={(e) => e.preventDefault()}
            style={{ ['--hold-ms' as string]: `${reduce ? 300 : HOLD_MS}ms` }}
            aria-describedby="cv-hold-help"
          >
            <span className="cv-hold-fill" aria-hidden="true" />
            <span className="cv-hold-text">
              <strong>{holding ? 'Keep holding…' : holdLabel}</strong>
              {canConvert && (
                <small>
                  {fmt(fromCents, from)} to {fmt(toCentsOut, to)}
                </small>
              )}
            </span>
          </button>
        </div>
        <p id="cv-hold-help" className="sr-only">
          Press and hold the button, or hold Space, until it fills.
        </p>

        <AnimatePresence>
          {justDone && (
            <motion.p
              className="cv-done"
              role="status"
              initial={reduce ? false : { opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <CheckIcon width={18} height={18} /> Converted {fmt(justDone.fromCents, justDone.from)} to{' '}
              {fmt(justDone.toCents, justDone.to)}. Sample only, no money moved.
            </motion.p>
          )}
        </AnimatePresence>
      </section>

      <aside className="cv-side">
        <section className="tile cv-balances" aria-labelledby="cv-bal-title">
          <h2 id="cv-bal-title" className="tile-title">
            Balances
          </h2>
          <ul>
            {CURRENCIES.map((c) => (
              <li key={c.code}>
                <CoinBadge code={c.code} size={36} />
                <span className="cv-b-name">
                  <strong>{c.code}</strong>
                  <small>{c.name}</small>
                </span>
                <span className="cv-b-amt num">
                  <Flow value={balances[c.code]} currency={c.code} locale={c.locale} cents />
                </span>
              </li>
            ))}
          </ul>
          <p className="tile-note">Everything starts in USD, the currency Lumora charges in.</p>
        </section>

        <section className="tile cv-history" aria-labelledby="cv-hist-title">
          <h2 id="cv-hist-title" className="tile-title">
            Conversions
          </h2>
          {done.length === 0 ? (
            <p className="cv-empty">Your conversions show here. Pick an amount and hold the button to try one.</p>
          ) : (
            <ul>
              <AnimatePresence initial={false}>
                {done.map((d) => (
                  <motion.li
                    key={d.id}
                    layout
                    initial={reduce ? false : { opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <span className="cv-h-pair">
                      <CoinBadge code={d.from} size={26} />
                      <CoinBadge code={d.to} size={26} />
                    </span>
                    <span className="cv-h-text">
                      <strong>
                        {d.from} to {d.to}
                      </strong>
                      <small>{d.at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small>
                    </span>
                    <span className="cv-h-amt num">
                      <span>{fmt(d.toCents, d.to)}</span>
                      <small>−{fmt(d.fromCents, d.from)}</small>
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </aside>
    </div>
  )
}
