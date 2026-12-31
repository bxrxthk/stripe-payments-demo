import { MotionConfig } from 'motion/react'
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ccy, type Ccy } from './fx'
import { prefersLessMotion, setMotionSetting } from './motion'
import { paletteCss, paletteOf, type PaletteId } from './palette'

/** Choices kept on this device: how Lumora looks, and how the dashboard opens. */
export interface Settings {
  palette: PaletteId
  glass: 'clear' | 'soft' | 'frosted'
  motion: 'full' | 'reduced'
  currency: Ccy
  period: 7 | 14 | 30
}

export const DEFAULTS: Settings = { palette: 'ember', glass: 'soft', motion: 'full', currency: 'USD', period: 14 }
export const SETTINGS_KEY = 'lumora.settings.r5'

const pick = <T,>(v: unknown, ok: readonly T[], fallback: T): T => (ok.includes(v as T) ? (v as T) : fallback)

/** Saved choices, each checked, so a stale or hand-edited value falls back to its default. */
export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>
    return {
      palette: pick(raw.palette, ['ember', 'cobalt', 'forest', 'violet', 'rose', 'graphite'] as const, DEFAULTS.palette),
      glass: pick(raw.glass, ['clear', 'soft', 'frosted'] as const, DEFAULTS.glass),
      motion: pick(raw.motion, ['full', 'reduced'] as const, DEFAULTS.motion),
      currency: pick(raw.currency, ['USD', 'EUR', 'INR'] as const, DEFAULTS.currency),
      period: pick(raw.period, [7, 14, 30] as const, DEFAULTS.period),
    }
  } catch {
    return { ...DEFAULTS }
  }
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
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const first = useRef(true)

  // Paint before the first frame, so a saved palette never flashes orange first.
  useLayoutEffect(() => {
    const root = document.documentElement
    if (!first.current && !prefersLessMotion()) {
      root.classList.add('theme-fade')
      window.setTimeout(() => root.classList.remove('theme-fade'), 500)
    }
    paintPalette(settings.palette)
    root.dataset.palette = settings.palette
  }, [settings.palette])
  useLayoutEffect(() => {
    document.documentElement.dataset.glass = settings.glass
  }, [settings.glass])
  useLayoutEffect(() => {
    setMotionSetting(settings.motion === 'reduced')
  }, [settings.motion])
  useEffect(() => {
    first.current = false
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // storage unavailable
    }
  }, [settings])

  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }))
  const reset = () => setSettings({ ...DEFAULTS })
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
