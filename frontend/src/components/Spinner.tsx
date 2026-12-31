import { useId } from 'react'
import { Coin } from './dashboard/Coin'

/** Lumora's loader: the USD coin from the dashboard, flipping on its edge. */
export function Spinner({ label, size = 16 }: { label?: string; size?: number }) {
  const id = useId().replace(/:/g, '')
  return (
    <span className="spinner coin-spin" style={{ width: size, height: size }} role="status" aria-label={label ?? 'Loading'}>
      <Coin metal="brass" sign="$" id={`spin-${id}`} />
    </span>
  )
}

/** A larger coin loader with a line of text, for a whole page or panel that is loading. */
export function CoinLoader({ text }: { text: string }) {
  return (
    <div className="coin-loader" role="status">
      <span className="coin-loader-coin" aria-hidden="true">
        <Spinner size={64} label={text} />
      </span>
      <span className="coin-loader-shadow" aria-hidden="true" />
      <p>{text}</p>
    </div>
  )
}
