import { AnimatePresence, motion } from 'motion/react'
import { useReducedMotion } from '../lib/motion'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../lib/CartContext'
import { MAX_PER_PRODUCT, cartCount } from '../lib/cart'
import { formatMoney } from '../lib/money'
import { estimateTax } from '../lib/pricing'
import { useProducts } from '../lib/useProducts'
import { ArrowRightIcon, BagIcon, MinusIcon, PlusIcon, XIcon } from './Icons'
import { Flow } from './motion/Flow'
import { ProductArt } from './ProductArt'

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 32, mass: 0.9 }

/** The bag: a sheet that springs in, items that slide and settle, totals that count. */
export function CartDrawer() {
  const { lines, dispatch, drawerOpen, setDrawerOpen } = useCart()
  const { products } = useProducts()
  const navigate = useNavigate()
  const reduce = useReducedMotion()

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
    <AnimatePresence>
      {drawerOpen && (
        <div className="bag5-root" key="bag">
          <motion.div
            className="bag5-scrim"
            onClick={() => setDrawerOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25 }}
          />
          <motion.aside
            className="bag5"
            role="dialog"
            aria-modal="true"
            aria-label="Your bag"
            initial={reduce ? { opacity: 0 } : { x: '104%' }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: '104%' }}
            transition={reduce ? { duration: 0 } : SPRING}
          >
            <div className="bag5-head">
              <h2>
                Your bag <span className="bag5-count num">{count}</span>
              </h2>
              <button className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close bag" data-tip="Close">
                <XIcon width={18} height={18} />
              </button>
            </div>

            {rows.length === 0 ? (
              <motion.div
                className="bag5-empty"
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <div className="bag5-empty-icon">
                  <BagIcon width={28} height={28} />
                </div>
                <h3>Your bag is empty</h3>
                <p>Pick something you like and it will wait for you here.</p>
                <button className="btn btn-secondary" onClick={() => setDrawerOpen(false)}>
                  Keep shopping
                </button>
              </motion.div>
            ) : (
              <>
                <motion.ul className="bag5-lines" layout>
                  <AnimatePresence initial={!reduce}>
                    {rows.map(({ line, product }, i) => (
                      <motion.li
                        key={product!.id}
                        layout
                        initial={{ opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0, transition: { ...SPRING, delay: 0.12 + i * 0.05 } }}
                        exit={{ opacity: 0, x: -60, transition: { duration: 0.22 } }}
                      >
                        <div className="bag5-thumb">
                          <ProductArt productId={product!.id} accent={product!.accent} />
                        </div>
                        <div className="bag5-info">
                          <div className="bag5-top">
                            <span className="bag5-name">{product!.name}</span>
                            <span className="num">{formatMoney(product!.unitAmount * line.quantity)}</span>
                          </div>
                          <span className="bag5-sub">{product!.tagline}</span>
                          <div className="bag5-bottom">
                            <div className="bag5-stepper" role="group" aria-label={`Quantity of ${product!.name}`}>
                              <button
                                aria-label="Decrease quantity"
                                data-tip="One less"
                                onClick={() =>
                                  dispatch({ type: 'setQuantity', productId: product!.id, quantity: line.quantity - 1 })
                                }
                              >
                                <MinusIcon width={14} height={14} />
                              </button>
                              <span className="bag5-qty" aria-live="polite">
                                <AnimatePresence mode="popLayout" initial={false}>
                                  <motion.span
                                    key={line.quantity}
                                    initial={{ y: 14, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    exit={{ y: -14, opacity: 0 }}
                                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                                  >
                                    {line.quantity}
                                  </motion.span>
                                </AnimatePresence>
                              </span>
                              <button
                                aria-label="Increase quantity"
                                data-tip="One more"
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
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>

                <motion.div
                  className="bag5-foot"
                  layout
                  initial={reduce ? false : { opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING, delay: 0.18 }}
                >
                  <dl className="bag5-sums">
                    <div>
                      <dt>
                        Subtotal, {count} {count === 1 ? 'item' : 'items'}
                      </dt>
                      <dd className="num">
                        <Flow value={subtotal} roll={false} />
                      </dd>
                    </div>
                    <div>
                      <dt>Shipping</dt>
                      <dd className="free">Free</dd>
                    </div>
                    <div>
                      <dt>Estimated tax</dt>
                      <dd className="num">
                        <Flow value={tax} roll={false} />
                      </dd>
                    </div>
                    <div className="bag5-total">
                      <dt>Total</dt>
                      <dd className="num">
                        <Flow value={subtotal + tax} roll={false} />
                      </dd>
                    </div>
                  </dl>
                  <button
                    className="btn btn-primary btn-lg btn-block bag5-go"
                    onClick={() => {
                      setDrawerOpen(false)
                      navigate('/checkout')
                    }}
                  >
                    Go to checkout <ArrowRightIcon width={18} height={18} />
                  </button>
                  <p className="bag5-fine">No hidden fees. You'll see the final total before you pay.</p>
                </motion.div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
