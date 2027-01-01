import { MotionConfig } from 'motion/react'
import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { ccy, type Ccy } from './fx'
import { prefersLessMotion, setMotionSetting } from './motion'
import { paletteCss, paletteOf, type PaletteId } from './palette'

/** Choices kept on this device: how Lumora looks, and how the dashboard opens. */
export interface Settings {
  palette: PaletteId
  /** Menu glass on phones, from 0 (clear) to 100 (frosted); 50 is the dock as designed. */
  glass: number
  motion: 'full' | 'reduced'
  currency: Ccy
  period: 7 | 14 | 30
}

export const DEFAULTS: Settings = { palette: 'ember', glass: 50, motion: 'full', currency: 'USD', period: 14 }
export const SETTINGS_KEY = 'lumora.settings.r5'

const pick = <T,>(v: unknown, ok: readonly T[], fallback: T): T => (ok.includes(v as T) ? (v as T) : fallback)

/** Saved choices, each checked, so a stale or hand-edited value falls back to its default. */
export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>
    return {
      palette: pick(raw.palette, ['ember', 'cobalt', 'forest', 'violet', 'rose', 'graphite'] as const, DEFAULTS.palette),
      glass: glassFrom(raw.glass),
      motion: pick(raw.motion, ['full', 'reduced'] as const, DEFAULTS.motion),
      currency: pick(raw.currency, ['USD', 'EUR', 'INR'] as const, DEFAULTS.currency),
      period: pick(raw.period, [7, 14, 30] as const, DEFAULTS.period),
    }
  } catch {
    return { ...DEFAULTS }
  }
}

/** Glass as saved: a number, or one of the three named levels saved before the slider. */
function glassFrom(v: unknown): number {
  if (v === 'clear') return 0
  if (v === 'soft') return 50
  if (v === 'frosted') return 100
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : DEFAULTS.glass
}

/** Drops onto the designed level when it lands close to it. */
export const snapGlass = (g: number) => (Math.abs(g - 50) <= 6 ? 50 : Math.min(100, Math.max(0, Math.round(g))))

type Stop = Record<string, number>
// The dock at three points: clear liquid glass, the soft glass it was designed with, and frosted.
// Soft is exactly the stylesheet's own values, so at 50 nothing is set.
const CLEAR: Stop = { blur: 2, sat: 120, td: 0.3, tl: 0.3, sa: 0.2, sb: 0.03, sc: 0.07, la: 0.6, lb: 0.22, lc: 0.34, rim: 0.34, hi: 0.62 }
const SOFT: Stop = { blur: 12, sat: 150, td: 0.5, tl: 0.5, sa: 0.13, sb: 0.02, sc: 0.05, la: 0.7, lb: 0.32, lc: 0.45, rim: 0.16, hi: 0.38 }
const FROSTED: Stop = { blur: 24, sat: 175, td: 0.8, tl: 0.82, sa: 0.14, sb: 0.04, sc: 0.07, la: 0.88, lb: 0.65, lc: 0.72, rim: 0.14, hi: 0.34 }

/** The dock's glass values at a point on the slider. */
export function glassAt(g: number): Stop {
  const [a, b, t] = g <= 50 ? [CLEAR, SOFT, g / 50] : [SOFT, FROSTED, (g - 50) / 50]
  return Object.fromEntries(Object.keys(SOFT).map((k) => [k, a[k] + (b[k] - a[k]) * t]))
}

/** Puts the glass level on the page as variables the dock reads; none at the designed level. */
export function paintGlass(g: number) {
  const root = document.documentElement
  const keys = ['blur', 'sat', 'td', 'tl', 'sa', 'sb', 'sc', 'la', 'lb', 'lc', 'rim', 'hi']
  if (g === 50) {
    for (const k of keys) root.style.removeProperty(`--g-${k}`)
    return
  }
  const v = glassAt(g)
  for (const k of keys) root.style.setProperty(`--g-${k}`, k === 'blur' ? `${v[k].toFixed(1)}px` : k === 'sat' ? `${v[k].toFixed(0)}%` : v[k].toFixed(3))
}

type VTDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void>; skipTransition?: () => void } }
let running: { finished: Promise<void>; skipTransition?: () => void } | null = null

/**
 * A change to how everything looks, made in one smooth pass: the whole page cross-fades once on
 * the graphics card (View Transitions) instead of every element running its own colour
 * transition. A tap that lands mid-fade finishes the last one at once and fades to the new pick.
 * Without View Transitions, or with less motion, the change is instant.
 */
export function smoothly(change: () => void) {
  const doc = document as VTDoc
  if (!doc.startViewTransition || prefersLessMotion()) return change()
  running?.skipTransition?.()
  const root = document.documentElement
  root.classList.add('look-vt')
  const t = doc.startViewTransition(() => flushSync(change))
  running = t
  t.finished.finally(() => {
    if (running === t) {
      running = null
      root.classList.remove('look-vt')
    }
  })
}

const Ctx = createContext<{ settings: Settings; set: (patch: Partial<Settings>) => void; reset: () => void }>({
  settings: DEFAULTS,
  set: () => {},
  reset: () => {},
})

/** Puts the palette's colours on the page (none for Ember, which is the stylesheet as written). */
function paintPalette(id: PaletteId) {
  let tag = document.getElementById('lumora-palette') as HTMLStyleElement | null
  const css = paletteCss(paletteOf(id))
  if (!css) {
    tag?.remove()
    return
  }
  if (!tag) {
    tag = document.createElement('style')
    tag.id = 'lumora-palette'
    document.head.appendChild(tag)
  }
  tag.textContent = css
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = loadSettings()
    // Mark less motion before anything renders. Set later (in an effect), pages drew their first
    // frame with full motion, then dropped it halfway, and parts stayed invisible (the empty
    // checkout after a refresh with Motion set to Reduced).
    if (saved.motion === 'reduced') document.documentElement.dataset.motion = 'reduced'
    return saved
  })

  // Paint before the first frame, so a saved palette never flashes orange first.
  useLayoutEffect(() => {
    paintPalette(settings.palette)
    document.documentElement.dataset.palette = settings.palette
  }, [settings.palette])
  useLayoutEffect(() => {
    paintGlass(settings.glass)
  }, [settings.glass])
  useLayoutEffect(() => {
    setMotionSetting(settings.motion === 'reduced')
  }, [settings.motion])
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // storage unavailable
    }
  }, [settings])

  const set = (patch: Partial<Settings>) => {
    const apply = () => setSettings((s) => ({ ...s, ...patch }))
    // Colour changes fade the whole page once; everything else changes in place.
    if (patch.palette !== undefined && patch.palette !== settings.palette) smoothly(apply)
    else apply()
  }
  const reset = () => smoothly(() => setSettings({ ...DEFAULTS }))
  return (
    <Ctx.Provider value={{ settings, set, reset }}>
      <MotionConfig reducedMotion={settings.motion === 'reduced' ? 'always' : 'user'}>{children}</MotionConfig>
    </Ctx.Provider>
  )
}

export const useSettings = () => useContext(Ctx)

/**
 * Dashboard totals in the chosen currency, at the converter's sample rates. Takes USD cents.
 * Payments themselves, refunds and receipts keep the currency they were charged in.
 */
export function useDisplayMoney() {
  const { settings } = useSettings()
  const c = ccy(settings.currency)
  return {
    code: c.code,
    locale: c.locale,
    converted: c.code !== 'USD',
    /** USD cents to cents of the chosen currency. */
    cents: (usdCents: number) => Math.round(usdCents * c.rate),
    text: (usdCents: number) =>
      new Intl.NumberFormat(c.locale, { style: 'currency', currency: c.code }).format(Math.round(usdCents * c.rate) / 100),
  }
}
