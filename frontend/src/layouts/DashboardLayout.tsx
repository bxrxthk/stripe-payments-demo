import { useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ChevronIcon, GridIcon, ListIcon, RefreshIcon, SearchIcon, StoreIcon } from '../components/Icons'
import { Logo } from '../components/Logo'
import { Spinner } from '../components/Spinner'
import { ThemeToggle } from '../components/ThemeToggle'
import { DashboardDataProvider, useDashboardData } from '../lib/DashboardData'
import { PREVIEW } from '../lib/env'
import { PreviewBanner } from './ShopLayout'

const PAYMENT_VIEWS = [
  { label: 'All payments', status: null },
  { label: 'Succeeded', status: 'SUCCEEDED' },
  { label: 'Refunds', status: 'REFUNDED' },
  { label: 'Failed', status: 'FAILED' },
]

export function DashboardLayout() {
  return (
    <DashboardDataProvider>
      {PREVIEW && <PreviewBanner />}
      <div className="dash">
        <Sidebar />
        <div className="dash-main">
          <TopBar />
          <div className="dash-content page-enter">
            <Outlet />
          </div>
        </div>
      </div>
    </DashboardDataProvider>
  )
}

function Sidebar() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const inPayments = pathname.startsWith('/dashboard/payments')
  const currentStatus = new URLSearchParams(search).get('status')

  function submit(e: FormEvent) {
    e.preventDefault()
    const q = query.trim()
    navigate(`/dashboard/payments${q ? `?q=${encodeURIComponent(q)}` : ''}`)
  }

  return (
    <aside className="sidebar">
      <Link to="/dashboard" className="sidebar-brand" aria-label="Dashboard home">
        <Logo />
      </Link>

      <form className="side-search" onSubmit={submit} role="search">
        <SearchIcon width={16} height={16} />
        <input
          placeholder="Search payments"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search payments"
        />
      </form>

      <nav className="side-nav" aria-label="Dashboard">
        <span className="side-group">Menu</span>
        <NavLink to="/dashboard" end>
          <GridIcon width={18} height={18} /> Overview
        </NavLink>
        <NavLink to="/dashboard/payments">
          <ListIcon width={18} height={18} /> Payments
          <ChevronIcon width={15} height={15} className={`side-caret ${inPayments ? 'open' : ''}`} />
        </NavLink>
        {inPayments && (
          <div className="side-tree">
            {PAYMENT_VIEWS.map((v) => (
              <Link
                key={v.label}
                to={`/dashboard/payments${v.status ? `?status=${v.status}` : ''}`}
                className={currentStatus === v.status ? 'current' : ''}
              >
                {v.label}
              </Link>
            ))}
          </div>
        )}
        <NavLink to="/" end>
          <StoreIcon width={18} height={18} /> Storefront
        </NavLink>
      </nav>

      <div className="sidebar-foot">
        <span className="account-mark" aria-hidden="true">
          LI
        </span>
        <div className="account-text">
          <strong>Lumora Inc.</strong>
          <span>Test account</span>
        </div>
      </div>
    </aside>
  )
}

function TopBar() {
  const { reload, loading } = useDashboardData()
  const { pathname } = useLocation()
  const title = pathname.startsWith('/dashboard/payments') ? 'Payments' : 'Overview'
  return (
    <div className="dash-topbar">
      <h1 className="dash-title">{title}</h1>
      <div className="topbar-actions">
        <span className="test-pill">Test data</span>
        <button className="pill-btn" onClick={reload} disabled={loading}>
          {loading ? <Spinner size={14} /> : <RefreshIcon width={15} height={15} />}
          <span className="hide-sm">Refresh</span>
        </button>
        <Link to="/" className="pill-btn pill-mint">
          <StoreIcon width={15} height={15} />
          <span className="hide-sm">Make a test purchase</span>
        </Link>
        <ThemeToggle />
      </div>
    </div>
  )
}
