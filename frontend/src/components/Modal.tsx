import { prefersLessMotion } from '../lib/motion'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

const OUT_MS = 200

/**
 * Native <dialog>: focus trapping, Esc to close and an inert background come for free.
 * It springs in, and on close it fades and sinks away before it leaves the page.
 */
export function Modal({
  onClose,
  labelledBy,
  className = '',
  children,
}: {
  onClose: () => void
  labelledBy: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [closing, setClosing] = useState(false)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal?.()
  }, [])
  const close = useCallback(() => {
    if (closing) return
    const still = prefersLessMotion() || import.meta.env.MODE === 'test'
    if (still) return onClose()
    setClosing(true)
    window.setTimeout(onClose, OUT_MS)
  }, [closing, onClose])
  return (
    <dialog
      ref={ref}
      className={`modal ${closing ? 'is-closing' : ''} ${className}`}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      {children}
    </dialog>
  )
}
