import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { prefersLessMotion } from './motion'

type Theme = 'light' | 'dark'
/** Light, dark, or whatever the device is set to. */
export type ThemeMode = Theme | 'device'
const KEY = 'lumora.theme.r5'

type Origin = { x: number; y: number }
const ThemeContext = createContext<{
  theme: Theme
  mode: ThemeMode
  toggle: (from?: Origin) => void
  setMode: (m: ThemeMode) => void
}>({ theme: 'light', mode: 'dark', toggle: () => {}, setMode: () => {} })

const deviceTheme = (): Theme => (window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark')

function initialMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'device') return saved
  } catch {
    // storage unavailable
  }
  // Round 5 is a night brand: dark is the default, light stays one tap away.
  return 'dark'
}

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => unknown }

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(initialMode)
  const [theme, setTheme] = useState<Theme>(() => {
    const m = initialMode()
    return m === 'device' ? deviceTheme() : m
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    try {
      localStorage.setItem(KEY, mode)
    } catch {
      // storage unavailable
    }
    if (mode !== 'device') return
    // Same as device: follow it when it changes, too.
    const mq = window.matchMedia?.('(prefers-color-scheme: light)')
    if (!mq) return
    const on = () => switchTo(mq.matches ? 'light' : 'dark')
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  /**
   * Switch themes with a circle of the new theme growing out of the button (View Transitions),
   * or a quick colour fade where the browser lacks them. Reduced motion switches at once.
   */
  const switchTo = (next: Theme, from?: Origin) => {
    if (next === document.documentElement.dataset.theme) return setTheme(next)
    const root = document.documentElement
    const reduce = prefersLessMotion()
    const apply = () => {
      root.dataset.theme = next
      setTheme(next)
    }
    if (reduce) return apply()
    const doc = document as ViewTransitionDoc
    if (doc.startViewTransition) {
      const x = from?.x ?? window.innerWidth - 40
      const y = from?.y ?? 40
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
      root.style.setProperty('--vt-x', `${x}px`)
      root.style.setProperty('--vt-y', `${y}px`)
      root.style.setProperty('--vt-r', `${r}px`)
      root.classList.add('theme-vt')
      const t = doc.startViewTransition(() => flushSync(apply)) as { finished?: Promise<void> }
      t.finished?.finally(() => root.classList.remove('theme-vt'))
      return
    }
    root.classList.add('theme-fade')
    apply()
    window.setTimeout(() => root.classList.remove('theme-fade'), 500)
  }
  /** The quick toggle picks the other theme outright, so it no longer follows the device. */
  const toggle = (from?: Origin) => {
    setModeState(theme === 'dark' ? 'light' : 'dark')
    switchTo(theme === 'dark' ? 'light' : 'dark', from)
  }
  const setMode = (m: ThemeMode) => {
    setModeState(m)
    switchTo(m === 'device' ? deviceTheme() : m)
  }

  return <ThemeContext.Provider value={{ theme, mode, toggle, setMode }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
