import { useEffect, useState, type MouseEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CartDrawer } from '../components/CartDrawer'
import { BagIcon } from '../components/Icons'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { useCart } from '../lib/CartContext'
import { cartCount } from '../lib/cart'
import { isSection, scrollToSection } from '../lib/sections'

export function ShopLayout() {
  const { lines, setDrawerOpen } = useCart()
  const count = cartCount(lines)
  const [solid, setSolid] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const onHome = pathname === '/'

  // Links to #collection and #how anywhere in the shop (top bar, hero, footer) scroll to the
  // section on the home page, or open the home page at it. Plain # links don't work inside
  // the preview frame, and on other pages there's no section to jump to.
  const onSectionLink = (e: MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = (e.target as HTMLElement).closest('a[href^="#"]')
    const id = a?.getAttribute('href')?.slice(1) ?? ''
    if (!a || !isSection(id)) return
    e.preventDefault()
    if (onHome && scrollToSection(id)) return
    navigate('/', { state: { section: id } })
  }

  // The header sits clear over the dark hero, then turns solid once you scroll.
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="shop r5" onClick={onSectionLink}>
      <header className={`r5-header ${solid ? 'is-solid' : ''}`}>
        <div className="container r5-header-inner">
          <Link to="/" className="logo-link" aria-label="Lumora home">
            <Logo />
          </Link>
          <nav className="r5-nav" aria-label="Main">
            <a href="#collection" className={onHome ? 'active' : undefined} aria-current={onHome ? 'page' : undefined}>
              Shop
            </a>
            <a href="#how" className="r5-nav-how">
              How it works
            </a>
            <NavLink to="/dashboard">Dashboard</NavLink>
          </nav>
          <div className="r5-actions">
            <ThemeToggle />
            <button className="r5-bag" onClick={() => setDrawerOpen(true)} aria-label={`Open bag, ${count} items`} data-tip="Bag" data-tip-side="bottom">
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

