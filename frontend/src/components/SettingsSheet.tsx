import { motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CURRENCIES } from '../lib/fx'
import { useReducedMotion } from '../lib/motion'
import { PALETTES, hexRgb, shift, type PaletteId } from '../lib/palette'
import { DEFAULTS, paintGlass, snapGlass, useSettings } from '../lib/settings'
import { useTheme, type ThemeMode } from '../lib/theme'
import { Modal } from './Modal'
import { CheckIcon, SlidersIcon, XIcon } from './Icons'

/** A row of choices that reads as one switch, with a pill that slides to the picked one. */
function Choice<T extends string | number>({
  label,
  name,
  value,
  options,
  onPick,
  hint,
}: {
  label: string
  name: string
  value: T
  options: { value: T; label: string }[]
  onPick: (v: T) => void
  hint?: ReactNode
}) {
  const reduce = useReducedMotion()
  return (
    <div className="st-field">
      <span className="st-label" id={`st-${name}`}>
        {label}
      </span>
      <div className="ov-seg st-seg" role="radiogroup" aria-labelledby={`st-${name}`}>
        {options.map((o) => (
          <button key={String(o.value)} type="button" role="radio" aria-checked={value === o.value} onClick={() => onPick(o.value)}>
            {value === o.value && (
              <motion.span
                layoutId={`st-${name}-pill`}
                className="ov-seg-pill"
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span>{o.label}</span>
          </button>
        ))}
      </div>
      {hint && <p className="st-hint">{hint}</p>}
    </div>
  )
}

const sw = (hex: string, id: PaletteId) => `rgb(${shift(hexRgb(hex), PALETTES.find((p) => p.id === id)!).join(' ')})`

/** Each palette as a small live swatch: its brand colour, its glow and its night, as the cards draw them. */
function Swatches({ value, onPick }: { value: PaletteId; onPick: (v: PaletteId) => void }) {
  // The tick moves the moment you tap; the colours follow a frame later, so the tap never waits
  // on the page repainting. Quick taps in a row end on the last one.
  const [picked, setPicked] = useState(value)
  const pending = useRef<PaletteId | null>(null)
  useEffect(() => {
    if (pending.current === null) setPicked(value)
  }, [value])
  const tap = (id: PaletteId) => {
    setPicked(id)
    const first = pending.current === null
    pending.current = id
    if (!first) return
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const last = pending.current!
        pending.current = null
        onPick(last)
      }),
    )
  }
  return (
    <div className="st-field">
      <span className="st-label" id="st-palette">
        Colour
      </span>
      <div className="st-swatches" role="radiogroup" aria-labelledby="st-palette">
        {PALETTES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={picked === p.id}
            className="st-swatch"
            onClick={() => tap(p.id)}
          >
            <span
              className="st-swatch-art"
              aria-hidden="true"
              style={{
                background: `linear-gradient(135deg, ${sw('ff9a5c', p.id)}, ${sw('ff5a1f', p.id)} 55%, ${sw('e0430c', p.id)})`,
              }}
            >
              <i style={{ background: sw('16100c', p.id) }} />
              <i style={{ background: sw('fff4ea', p.id) }} />
              {picked === p.id && <CheckIcon width={16} height={16} />}
            </span>
            <span className="st-swatch-name">
              {p.name}
              {p.id === 'ember' && <small> Default</small>}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** A small glass dock over a striped strip, so the frost level shows before you leave the sheet. */
function GlassPreview() {
  return (
    <div className="st-glass" aria-hidden="true">
      <div className="st-glass-bg">
        <span>Payments</span>
        <span>$4,591.08</span>
        <span>Convert</span>
      </div>
      <div className="st-glass-dock">
        <i className="on" />
        <i />
        <i />
        <i />
      </div>
    </div>
  )
}

function usePhone() {
  const q = '(max-width: 760px)'
  const [on, setOn] = useState(() => window.matchMedia?.(q).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(q)
    if (!mq) return
    const f = () => setOn(mq.matches)
    mq.addEventListener?.('change', f)
    return () => mq.removeEventListener?.('change', f)
  }, [])
  return on
}

const glassWord = (g: number) => (g <= 15 ? 'Clear' : g < 44 ? 'Light frost' : g <= 56 ? 'Soft' : g < 85 ? 'Heavy frost' : 'Frosted')

/**
 * Menu glass as a slider from clear to frosted. The dock and the preview follow the thumb as it
 * moves (no re-render, just the page's glass variables); letting go saves it, with a gentle snap
 * onto Soft, the level the dock was designed with.
 */
function GlassSlider({ value, onCommit }: { value: number; onCommit: (g: number) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [word, setWord] = useState(glassWord(value))
  useEffect(() => {
    if (ref.current && Number(ref.current.value) !== value) ref.current.value = String(value)
    setWord(glassWord(value))
  }, [value])
  const live = () => {
    const g = Number(ref.current!.value)
    paintGlass(g)
    setWord(glassWord(g))
    ref.current!.style.setProperty('--pct', `${g}%`)
  }
  const commit = () => {
    const g = snapGlass(Number(ref.current!.value))
    ref.current!.value = String(g)
    ref.current!.style.setProperty('--pct', `${g}%`)
    paintGlass(g)
    setWord(glassWord(g))
    if (g !== value) onCommit(g)
  }
  return (
    <div className="st-field">
      <span className="st-label st-label-row">
        <label htmlFor="st-glass">Menu glass</label>
        <span className="st-value" aria-hidden="true">
          {word}
        </span>
      </span>
      <div className="st-range">
        <input
          id="st-glass"
          ref={ref}
          type="range"
          min={0}
          max={100}
          step={1}
          defaultValue={value}
          style={{ ['--pct' as string]: `${value}%` }}
          aria-valuetext={word}
          onInput={live}
          onPointerUp={commit}
          onKeyUp={commit}
          onBlur={commit}
          onTouchEnd={commit}
        />
        <span className="st-range-ends" aria-hidden="true">
          <span>Clear</span>
          <span className="st-range-mid">Soft</span>
          <span>Frosted</span>
        </span>
      </div>
      <GlassPreview />
    </div>
  )
}

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { settings, set, reset } = useSettings()
  const { mode, setMode } = useTheme()
  const phone = usePhone()
  const deviceCalm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const isDefault = JSON.stringify(settings) === JSON.stringify(DEFAULTS) && mode === 'dark'
  return (
    <Modal onClose={onClose} labelledBy="st-title" className="st-sheet">
      <div className="modal-head">
        <h2 id="st-title">Settings</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings" data-tip="Close">
          <XIcon width={18} height={18} />
        </button>
      </div>
      <div className="modal-body st-body">
        <section className="st-group" aria-labelledby="st-look">
          <h3 id="st-look">Appearance</h3>
          <Swatches value={settings.palette} onPick={(palette) => set({ palette })} />
          <Choice<ThemeMode>
            label="Theme"
            name="theme"
            value={mode}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'device', label: 'Same as device' },
            ]}
            onPick={setMode}
          />
          {phone && <GlassSlider value={settings.glass} onCommit={(glass) => set({ glass })} />}
          <Choice
            label="Motion"
            name="motion"
            value={deviceCalm ? 'reduced' : settings.motion}
            options={[
              { value: 'full', label: 'Full' },
              { value: 'reduced', label: 'Reduced' },
            ]}
            onPick={(motion) => set({ motion })}
            hint={
              deviceCalm
                ? 'Your device asks for less motion, so it stays reduced.'
                : settings.motion === 'reduced'
                  ? 'Figures land without spinning, and screens switch without sliding.'
                  : 'Figures spin like reels and screens slide into place.'
            }
          />
        </section>
        <section className="st-group" aria-labelledby="st-dash">
          <h3 id="st-dash">Dashboard</h3>
          <Choice
            label="Show totals in"
            name="currency"
            value={settings.currency}
            options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.sign} ${c.code}` }))}
            onPick={(currency) => set({ currency })}
            hint={
              settings.currency === 'USD'
                ? 'Payments are taken in US dollars.'
                : 'Totals are converted at the sample rates. Each payment, refund and receipt keeps the currency it was charged in.'
            }
          />
          <Choice
            label="Overview opens on"
            name="period"
            value={settings.period}
            options={[
              { value: 7, label: '7 days' },
              { value: 14, label: '14 days' },
              { value: 30, label: '30 days' },
            ]}
            onPick={(period) => set({ period })}
          />
        </section>
      </div>
      <div className="modal-foot st-foot">
        <button
          type="button"
          className="quiet-btn"
          disabled={isDefault}
          onClick={() => {
            reset()
            setMode('dark')
          }}
        >
          Reset to default
        </button>
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  )
}

export function SettingsButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="icon-btn settings-btn" onClick={() => setOpen(true)} aria-label="Settings" data-tip="Settings" aria-haspopup="dialog">
        <SlidersIcon width={18} height={18} />
      </button>
      {open && <SettingsSheet onClose={() => setOpen(false)} />}
    </>
  )
}
