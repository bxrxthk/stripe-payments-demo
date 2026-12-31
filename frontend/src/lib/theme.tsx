import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

type Theme = 'light' | 'dark'
const KEY = 'lumora.theme.r5'

type Origin = { x: number; y: number }
const ThemeContext = createContext<{ theme: Theme; toggle: (from?: Origin) => void }>({ theme: 'light', toggle: () => {} })

function initial(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // storage unavailable
  }
  // Round 5 is a night brand: dark is the default, light stays one tap away.
  return 'dark'
}

type ViewTransitionDoc = Document & { startViewTransition?: (cb: () => void) => unknown }

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initial)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      // storage unavailable
    }
  }, [theme])

  /**
   * Switch themes with a circle of the new theme growing out of the button (View Transitions),
   * or a quick colour fade where the browser lacks them. Reduced motion switches at once.
   */
  const toggle = (from?: Origin) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    const root = document.documentElement
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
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

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
