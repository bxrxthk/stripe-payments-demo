import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { BagIcon, LockIcon, MinusIcon, PlusIcon, XIcon } from '../components/Icons'
import { ProductArt } from '../components/ProductArt'
import { Spinner } from '../components/Spinner'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { PREVIEW } from '../lib/env'
import { useCart } from '../lib/CartContext'
import { MAX_PER_PRODUCT, cartCount } from '../lib/cart'
import { formatMoney } from '../lib/money'
import type { Product } from '../lib/types'

export function StorePage() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    api
      .products()
      .then(setProducts)
      .catch((e: unknown) => setLoadError(e instanceof Error ? e.message : 'Could not load products'))
  }, [])

  return (
    <div className="store">
      <section className="store-main">
        <div className="page-intro">
          <p className="eyebrow">Spring collection</p>
          <h1>Small things for a calmer desk</h1>
          <p className="lede">
            Pick a few items and pay with Stripe Checkout. Payments are confirmed by a signed webhook before an order
            shows as paid.
          </p>
        </div>

        {loadError && <p className="alert">{loadError}</p>}

        <div className="product-grid">
          {products === null && !loadError
            ? Array.from({ length: 6 }, (_, i) => <div key={i} className="product-card skeleton" />)
            : products?.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <CartPanel products={products ?? []} />
    </div>
  )
}

function ProductCard({ product }: { product: Product }) {
  const { lines, dispatch } = useCart()
  const inCart = lines.find((l) => l.productId === product.id)?.quantity ?? 0
  return (
    <article className="product-card">
      <div className="product-media">
        <ProductArt productId={product.id} accent={product.accent} />
      </div>
      <div className="product-body">
        <div className="product-heading">
          <h3>{product.name}</h3>
          <span className="price">{formatMoney(product.unitAmount, product.currency)}</span>
        </div>
        <p className="muted small">{product.tagline}</p>
        <button
          className={`button ${inCart ? 'button-soft' : 'button-outline'} button-block`}
          onClick={() => dispatch({ type: 'add', productId: product.id })}
          disabled={inCart >= MAX_PER_PRODUCT}
        >
          {inCart ? (
            <>
              <PlusIcon width={16} height={16} /> Add another · {inCart} in bag
            </>
          ) : (
            <>
              <BagIcon width={16} height={16} /> Add to bag
            </>
          )}
        </button>
      </div>
    </article>
  )
}

function CartPanel({ products }: { products: Product[] }) {
  const { lines, dispatch } = useCart()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const rows = useMemo(
    () =>
      lines
        .map((l) => ({ line: l, product: products.find((p) => p.id === l.productId) }))
        .filter((r): r is { line: typeof r.line; product: Product } => r.product !== undefined),
    [lines, products],
  )
  const subtotal = rows.reduce((sum, r) => sum + r.product.unitAmount * r.line.quantity, 0)
  const count = cartCount(lines)

  async function checkout(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const session = await api.createCheckout(
        rows.map((r) => ({ productId: r.line.productId, quantity: r.line.quantity })),
        email.trim(),
      )
      if (PREVIEW) {
        navigate(session.url)
        return
      }
      // Stripe hosts the payment page; card details never touch our servers.
      window.location.assign(session.url)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start checkout')
      setSubmitting(false)
    }
  }

  return (
    <aside className="cart" aria-label="Shopping bag">
      <div className="cart-card">
        <div className="cart-header">
          <h2>Your bag</h2>
          {count > 0 && <span className="muted small">{count} {count === 1 ? 'item' : 'items'}</span>}
        </div>

        {rows.length === 0 ? (
          <div className="cart-empty">
            <BagIcon width={28} height={28} />
            <p>Your bag is empty</p>
            <span className="muted small">Add something you like to try the checkout.</span>
          </div>
        ) : (
          <form onSubmit={checkout}>
            <ul className="cart-lines">
              {rows.map(({ line, product }) => (
                <li key={product.id} className="cart-line">
                  <div className="cart-thumb">
                    <ProductArt productId={product.id} accent={product.accent} />
                  </div>
                  <div className="cart-line-info">
                    <div className="cart-line-top">
                      <span className="strong">{product.name}</span>
                      <button
                        type="button"
                        className="icon-button small"
                        aria-label={`Remove ${product.name}`}
                        onClick={() => dispatch({ type: 'remove', productId: product.id })}
                      >
                        <XIcon width={16} height={16} />
                      </button>
                    </div>
                    <div className="cart-line-bottom">
                      <div className="stepper" role="group" aria-label={`Quantity of ${product.name}`}>
                        <button
                          type="button"
                          aria-label="Decrease"
                          onClick={() =>
                            dispatch({ type: 'setQuantity', productId: product.id, quantity: line.quantity - 1 })
                          }
                        >
                          <MinusIcon width={14} height={14} />
                        </button>
                        <span aria-live="polite">{line.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase"
                          disabled={line.quantity >= MAX_PER_PRODUCT}
                          onClick={() =>
                            dispatch({ type: 'setQuantity', productId: product.id, quantity: line.quantity + 1 })
                          }
                        >
                          <PlusIcon width={14} height={14} />
                        </button>
                      </div>
                      <span>{formatMoney(product.unitAmount * line.quantity, product.currency)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <dl className="totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatMoney(subtotal)}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>Free</dd>
              </div>
              <div className="total">
                <dt>Total</dt>
                <dd>{formatMoney(subtotal)}</dd>
              </div>
            </dl>

            <label className="field">
              <span className="field-label">Email for receipt (optional)</span>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </label>

            {error && <p className="alert">{error}</p>}

            <button className="button button-primary button-block button-lg" disabled={submitting}>
              {submitting ? <Spinner label="Redirecting" /> : <LockIcon width={18} height={18} />}
              {submitting ? 'Redirecting to Stripe…' : `Pay ${formatMoney(subtotal)}`}
            </button>
            <p className="secure-note">
              <LockIcon width={14} height={14} /> Secure checkout hosted by Stripe
            </p>
          </form>
        )}
      </div>

      <div className="test-cards">
        <h3>Test cards</h3>
        <ul>
          <li>
            <code>4242 4242 4242 4242</code> <span>Succeeds</span>
          </li>
          <li>
            <code>4000 0000 0000 9995</code> <span>Declined</span>
          </li>
          <li>
            <code>4000 0025 0000 3155</code> <span>Needs 3D Secure</span>
          </li>
        </ul>
      </div>
    </aside>
  )
}
