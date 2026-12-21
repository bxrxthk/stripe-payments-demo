import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../lib/CartContext'
import { MAX_PER_PRODUCT, cartCount } from '../lib/cart'
import { formatMoney } from '../lib/money'
import { estimateTax } from '../lib/pricing'
import { useProducts } from '../lib/useProducts'
import { ArrowRightIcon, BagIcon, MinusIcon, PlusIcon, XIcon } from './Icons'
import { ProductArt } from './ProductArt'

export function CartDrawer() {
  const { lines, dispatch, drawerOpen, setDrawerOpen } = useCart()
  const { products } = useProducts()
  const navigate = useNavigate()

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen, setDrawerOpen])

  const rows = lines
    .map((line) => ({ line, product: products?.find((p) => p.id === line.productId) }))
    .filter((r) => r.product)
  const subtotal = rows.reduce((s, r) => s + r.product!.unitAmount * r.line.quantity, 0)
  const tax = estimateTax(subtotal)
  const count = cartCount(lines)

  return (
    <div className={`drawer-root ${drawerOpen ? 'open' : ''}`} aria-hidden={!drawerOpen}>
      <div className="drawer-scrim" onClick={() => setDrawerOpen(false)} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Your bag" inert={!drawerOpen}>
        <div className="drawer-head">
          <h2>Your bag</h2>
          <button className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close bag">
            <XIcon width={18} height={18} />
          </button>
        </div>

        {rows.length === 0 ? (
          <div className="drawer-empty">
            <div className="empty-icon">
              <BagIcon width={26} height={26} />
            </div>
            <h3>Your bag is empty</h3>
            <p>Pick something you like and it will wait for you here.</p>
            <button className="btn btn-secondary" onClick={() => setDrawerOpen(false)}>
              Keep shopping
            </button>
          </div>
        ) : (
          <>
            <ul className="drawer-lines">
              {rows.map(({ line, product }) => (
                <li key={product!.id}>
                  <div className="line-thumb">
                    <ProductArt productId={product!.id} accent={product!.accent} />
                  </div>
                  <div className="line-info">
                    <div className="line-top">
                      <span className="line-name">{product!.name}</span>
                      <span className="num">{formatMoney(product!.unitAmount * line.quantity)}</span>
                    </div>
                    <span className="line-sub">{product!.tagline}</span>
                    <div className="line-bottom">
                      <div className="stepper" role="group" aria-label={`Quantity of ${product!.name}`}>
                        <button
                          aria-label="Decrease quantity"
                          onClick={() =>
                            dispatch({ type: 'setQuantity', productId: product!.id, quantity: line.quantity - 1 })
                          }
                        >
                          <MinusIcon width={14} height={14} />
                        </button>
                        <span aria-live="polite">{line.quantity}</span>
                        <button
                          aria-label="Increase quantity"
                          disabled={line.quantity >= MAX_PER_PRODUCT}
                          onClick={() =>
                            dispatch({ type: 'setQuantity', productId: product!.id, quantity: line.quantity + 1 })
                          }
                        >
                          <PlusIcon width={14} height={14} />
                        </button>
                      </div>
                      <button className="link-btn" onClick={() => dispatch({ type: 'remove', productId: product!.id })}>
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="drawer-foot">
              <dl className="breakdown">
                <div>
                  <dt>Subtotal · {count} {count === 1 ? 'item' : 'items'}</dt>
                  <dd>{formatMoney(subtotal)}</dd>
                </div>
                <div>
                  <dt>Shipping</dt>
                  <dd className="free">Free</dd>
                </div>
                <div>
                  <dt>Estimated tax</dt>
                  <dd>{formatMoney(tax)}</dd>
                </div>
                <div className="breakdown-total">
                  <dt>Total</dt>
                  <dd>{formatMoney(subtotal + tax)}</dd>
                </div>
              </dl>
              <button
                className="btn btn-primary btn-lg btn-block"
                onClick={() => {
                  setDrawerOpen(false)
                  navigate('/checkout')
                }}
              >
                Go to checkout <ArrowRightIcon width={18} height={18} />
              </button>
              <p className="fineprint">No hidden fees. You'll see the final total before you pay.</p>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
