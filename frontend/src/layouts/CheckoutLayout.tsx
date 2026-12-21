import { Link, Outlet } from 'react-router-dom'
import { LockIcon } from '../components/Icons'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { PREVIEW } from '../lib/env'
import { PreviewBanner } from './ShopLayout'

/** A focused, distraction-free frame for paying: no store navigation, just the brand and trust cues. */
export function CheckoutLayout() {
  return (
    <div className="checkout-shell">
      {PREVIEW && <PreviewBanner />}
      <header className="checkout-header">
        <div className="container checkout-header-inner">
          <Link to="/" className="logo-link" aria-label="Back to Lumora">
            <Logo />
          </Link>
          <span className="secure-pill">
            <LockIcon width={14} height={14} /> Secure checkout
          </span>
          <div className="header-actions">
            <span className="test-pill">Test mode</span>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="page-enter">
        <Outlet />
      </main>
    </div>
  )
}
