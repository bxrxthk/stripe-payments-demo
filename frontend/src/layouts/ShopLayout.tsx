import { useEffect, useState } from 'react'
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
  const [solid, setSolid] = useState(false)

  // The header sits clear over the dark hero, then turns solid once you scroll.
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="shop r5">
      {PREVIEW && <PreviewBanner />}
      <header className={`r5-header ${solid ? 'is-solid' : ''}`}>
        <div className="container r5-header-inner">
          <Link to="/" className="logo-link" aria-label="Lumora home">
            <Logo />
          </Link>
          <nav className="r5-nav" aria-label="Main">
            <NavLink to="/" end>
              Shop
            </NavLink>
            <a href="#how" className="r5-nav-how">
              How it works
            </a>
            <NavLink to="/dashboard">Dashboard</NavLink>
          </nav>
          <div className="r5-actions">
            <ThemeToggle />
            <button className="r5-bag" onClick={() => setDrawerOpen(true)} aria-label={`Open bag, ${count} items`}>
              <BagIcon width={18} height={18} />
              <span className="r5-bag-word">Bag</span>
              {count > 0 && <span className="r5-bag-count">{count}</span>}
            </button>
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="r5-footer">
        <div className="container r5-footer-inner">
          <Logo />
          <p>A demo store. Payments run in Stripe test mode, so no real money moves.</p>
          <nav aria-label="Footer">
            <a href="#collection">Shop</a>
            <a href="#how">How it works</a>
            <Link to="/dashboard">Dashboard</Link>
          </nav>
        </div>
        <span className="r5-outline" aria-hidden="true">
          LUMORA
        </span>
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
