import { useReducedMotion as useDeviceReducedMotion } from 'motion/react'
import { useSyncExternalStore } from 'react'

/**
 * Less motion, from either place it can be asked for: the device's own reduced-motion setting,
 * which always wins, or Lumora's Settings (Motion: Reduced), kept as data-motion on the page.
 */
const EVENT = 'lumora:motion'
const fromSettings = () => typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduced'

export function prefersLessMotion() {
  return fromSettings() || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
}

export function setMotionSetting(reduced: boolean) {
  const root = document.documentElement
  if (reduced) root.dataset.motion = 'reduced'
  else delete root.dataset.motion
  window.dispatchEvent(new Event(EVENT))
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb)
  return () => window.removeEventListener(EVENT, cb)
}

/** Drop-in for motion's useReducedMotion that also honours the Settings choice. */
export function useReducedMotion(): boolean {
  const device = useDeviceReducedMotion()
  const chosen = useSyncExternalStore(subscribe, fromSettings, () => false)
  return !!device || chosen
}
