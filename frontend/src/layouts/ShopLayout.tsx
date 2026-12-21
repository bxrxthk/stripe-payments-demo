import { Link, NavLink, Outlet } from 'react-router-dom'
import { CartDrawer } from '../components/CartDrawer'
import { BagIcon } from '../components/Icons'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { useCart } from '../lib/CartContext'
import { cartCount } from '../lib/cart'
import { PREVIEW } from '../lib/env'

export function ShopLayout() {
  const { lines, setDrawerOpen } = useCart()
  const count = cartCount(lines)
  return (
    <div className="shop">
      {PREVIEW && <PreviewBanner />}
      <header className="shop-header">
        <div className="container shop-header-inner">
          <Link to="/" className="logo-link" aria-label="Lumora home">
            <Logo />
          </Link>
          <nav className="shop-nav">
            <NavLink to="/" end>
              Shop
            </NavLink>
            <NavLink to="/dashboard">Dashboard</NavLink>
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            <button className="bag-btn" onClick={() => setDrawerOpen(true)} aria-label={`Open bag, ${count} items`}>
              <BagIcon width={18} height={18} />
              <span>Bag</span>
              {count > 0 && <span className="bag-count">{count}</span>}
            </button>
          </div>
        </div>
      </header>
      <main className="page-enter">
        <Outlet />
      </main>
      <footer className="shop-footer">
        <div className="container shop-footer-inner">
          <Logo />
          <p>A demo store. Payments run in Stripe test mode, so no real money moves.</p>
        </div>
      </footer>
      <CartDrawer />
    </div>
  )
}

export function PreviewBanner() {
  return (
    <div className="preview-banner">
      Interactive preview with sample data. The real app takes payments through Stripe test mode.
    </div>
  )
}
