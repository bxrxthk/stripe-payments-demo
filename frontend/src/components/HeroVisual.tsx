import { formatMoney } from '../lib/money'
import { CheckIcon } from './Icons'
import { ProductArt } from './ProductArt'

/**
 * The one bold moment on the page: a colour panel with two payment cards,
 * the featured lamp and the payment confirmation a customer sees.
 */
export function HeroVisual() {
  return (
    <div className="hero-visual" aria-hidden="true">
      <div className="hero-panel">
        <svg className="hero-spark" viewBox="0 0 24 24">
          <path d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0Z" />
        </svg>
        <p className="hero-panel-label">
          Card, UPI
          <br />
          and wallets
        </p>
        <div className="pay-card pay-card-back">
          <CardFace number="5555" theme="b" />
        </div>
        <div className="pay-card pay-card-front">
          <CardFace number="4242" theme="a" />
        </div>
      </div>
      <div className="hero-product">
        <ProductArt productId="desk-lamp" accent="amber" bare />
      </div>
      <div className="hero-receipt">
        <span className="hero-receipt-icon">
          <CheckIcon width={16} height={16} />
        </span>
        <div>
          <span className="hero-receipt-title">Payment received</span>
          <span className="hero-receipt-sub">Visa ending 4242, just now</span>
        </div>
        <strong>{formatMoney(9612)}</strong>
      </div>
    </div>
  )
}

function CardFace({ number, theme }: { number: string; theme: 'a' | 'b' }) {
  return (
    <div className={`card-face card-face-${theme}`}>
      <svg viewBox="0 0 28 28" className="card-logo">
        <path d="M9 7.5v13h10" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="19" cy="10" r="2.5" fill="currentColor" />
      </svg>
      <span className="card-chip" />
      <span className="card-number">•••• •••• •••• {number}</span>
      <div className="card-strip">
        <span>
          <small>Exp</small>12/29
        </span>
        <span className="card-network">{theme === 'a' ? 'VISA' : 'MC'}</span>
      </div>
    </div>
  )
}
