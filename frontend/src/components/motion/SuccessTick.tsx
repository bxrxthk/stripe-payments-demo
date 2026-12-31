import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../lib/motion'

/**
 * The payment success tick, played with Lottie. Lottie loads only when a tick is about to show,
 * so it stays out of the first page load. Until then, and with reduced motion, a still tick shows.
 */
export function SuccessTick({ disc = true, size = 88, className = '' }: { disc?: boolean; size?: number; className?: string }) {
  const host = useRef<HTMLSpanElement>(null)
  const reduce = useReducedMotion()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (reduce || typeof window === 'undefined' || !host.current || !('SVGElement' in window) || import.meta.env.MODE === 'test') return
    let anim: { destroy: () => void } | null = null
    let gone = false
    Promise.all([import('lottie-web/build/player/lottie_light'), import('./tickAnimation')]).then(([lottie, data]) => {
      if (gone || !host.current) return
      anim = lottie.default.loadAnimation({
        container: host.current,
        renderer: 'svg',
        loop: false,
        autoplay: true,
        animationData: data.tickAnimation({ disc }),
      })
      setPlaying(true)
    }).catch(() => {})
    return () => {
      gone = true
      anim?.destroy()
    }
  }, [disc, reduce])

  return (
    <span className={`success-tick ${disc ? 'has-disc' : 'tick-only'} ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <span ref={host} className="success-tick-anim" />
      {!playing && (
        <svg className="success-tick-still" viewBox="0 0 120 120">
          {disc && <circle cx="60" cy="60" r="50" />}
          <path d={disc ? 'M41 62 54 75 80 47' : 'M26 64 49 87 96 36'} />
        </svg>
      )}
    </span>
  )
}
