import usd from '../../assets/coins/usd.webp'
import eur from '../../assets/coins/eur.webp'
import inr from '../../assets/coins/inr.webp'
import usdFlat from '../../assets/coins/usd-flat.webp'

// Real coin photos (Unsplash License), cut out. Credits in src/assets/coins/CREDITS.md.
export const COIN_PHOTOS = { USD: usd, EUR: eur, INR: inr } as const
export const USD_FACE = usdFlat

export function CoinPhoto({ code }: { code: keyof typeof COIN_PHOTOS }) {
  return <img className="coin-photo" src={COIN_PHOTOS[code]} alt="" width={320} height={320} loading="lazy" decoding="async" draggable={false} />
}
