import { NavLink, Outlet } from 'react-router-dom'
import { useCart } from '../lib/CartContext'
import { PREVIEW } from '../lib/env'
import { cartCount } from '../lib/cart'
import { BagIcon, ChartIcon } from './Icons'

export function Layout() {
  const { lines } = useCart()
  const count = cartCount(lines)
  return (
    <div className="app">
      {PREVIEW && (
        <div className="preview-banner">
          Interactive preview with sample data. The real app talks to Stripe test mode through a Spring Boot API.
        </div>
      )}
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand" aria-label="Lumora home">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32">
                <circle cx="16" cy="16" r="7" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle cx="16" cy="16" r="2.5" fill="currentColor" />
              </svg>
            </span>
            Lumora
          </NavLink>
          <span className="test-badge" title="Stripe test mode: no real cards are charged">
            Test mode
          </span>
          <nav className="nav">
            <NavLink to="/" end className="nav-link">
              <BagIcon />
              <span>Store</span>
              {count > 0 && <span className="nav-count">{count}</span>}
            </NavLink>
            <NavLink to="/dashboard" className="nav-link">
              <ChartIcon />
              <span>Dashboard</span>
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        Demo store running on Stripe test mode. Use card 4242 4242 4242 4242, any future date and any CVC.
      </footer>
    </div>
  )
}
