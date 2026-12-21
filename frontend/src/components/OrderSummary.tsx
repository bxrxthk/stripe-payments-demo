import { formatMoney } from '../lib/money'
import type { Payment, Product } from '../lib/types'
import { ProductArt } from './ProductArt'

/** The transparent breakdown: every line that adds up to what the customer pays. */
export function OrderSummary({
  payment,
  products,
  taxRateBps,
}: {
  payment: Payment
  products: Product[]
  taxRateBps: number
}) {
  return (
    <div className="summary">
      <p className="summary-eyebrow">You pay</p>
      <p className="summary-amount num">{formatMoney(payment.amountTotal, payment.currency)}</p>
      <p className="summary-note">Including tax. Shipping is free.</p>

      <ul className="summary-items">
        {payment.items.map((item) => {
          const product = products.find((p) => p.id === item.productId)
          return (
            <li key={item.productId}>
              <div className="summary-thumb">
                {product && <ProductArt productId={product.id} accent={product.accent} />}
                {item.quantity > 1 && <span className="qty-dot">{item.quantity}</span>}
              </div>
              <div className="summary-item-text">
                <span>{item.name}</span>
                <small>
                  {item.quantity} × {formatMoney(item.unitAmount, payment.currency)}
                </small>
              </div>
              <span className="num">{formatMoney(item.unitAmount * item.quantity, payment.currency)}</span>
            </li>
          )
        })}
      </ul>

      <dl className="breakdown">
        <div>
          <dt>Subtotal</dt>
          <dd>{formatMoney(payment.subtotal, payment.currency)}</dd>
        </div>
        <div>
          <dt>Shipping</dt>
          <dd className="free">Free</dd>
        </div>
        <div>
          <dt>Payment fee</dt>
          <dd className="free">None</dd>
        </div>
        <div>
          <dt>Sales tax ({(taxRateBps / 100).toFixed(taxRateBps % 100 ? 2 : 0)}%)</dt>
          <dd>{formatMoney(payment.taxAmount, payment.currency)}</dd>
        </div>
        <div className="breakdown-total">
          <dt>Total</dt>
          <dd>{formatMoney(payment.amountTotal, payment.currency)}</dd>
        </div>
      </dl>
    </div>
  )
}
