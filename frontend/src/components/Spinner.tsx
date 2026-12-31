import { USD_FACE } from './dashboard/CoinPhoto'

/** Lumora's loader: a real US quarter, flipping on its edge. */
export function Spinner({ label, size = 16 }: { label?: string; size?: number }) {
  return (
    <span className="spinner coin-spin" style={{ width: size, height: size }} role="status" aria-label={label ?? 'Loading'}>
      <img src={USD_FACE} alt="" width={size} height={size} draggable={false} />
    </span>
  )
}

/** A larger coin loader with a line of text, for a whole page or panel that is loading. */
export function CoinLoader({ text }: { text: string }) {
  return (
    <div className="coin-loader" role="status">
      <span className="coin-loader-coin" aria-hidden="true">
        <Spinner size={72} label={text} />
      </span>
      <span className="coin-loader-shadow" aria-hidden="true" />
      <p>{text}</p>
    </div>
  )
}
