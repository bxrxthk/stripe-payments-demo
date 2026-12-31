import { useEffect } from 'react'
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { CheckoutLayout } from './layouts/CheckoutLayout'
import { DashboardLayout } from './layouts/DashboardLayout'
import { ShopLayout } from './layouts/ShopLayout'
import { CartProvider } from './lib/CartContext'
import { PREVIEW } from './lib/env'
import { ThemeProvider } from './lib/theme'
import { SettingsProvider } from './lib/settings'
import { TooltipLayer } from './components/Tooltip'
import { CheckoutPage } from './pages/CheckoutPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ReceiptPage } from './pages/ReceiptPage'
import { ShopPage } from './pages/ShopPage'
import { OverviewPage } from './pages/dashboard/OverviewPage'
import { ConvertPage } from './pages/dashboard/ConvertPage'
import { WorkspacePage } from './pages/dashboard/WorkspacePage'

// The static preview runs inside a frame, so it keeps routes in memory instead of the address bar.
// The claude.ai preview runs in a frame with no addresses of its own, so it keeps the route in
// memory. Everywhere else, including the hosted demo (built with VITE_ROUTER=browser), real
// addresses, so a refresh or a shared link opens the same page.
const Router = PREVIEW && import.meta.env.VITE_ROUTER !== 'browser' ? MemoryRouter : BrowserRouter

export default function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
      <TooltipLayer />
      <CartProvider>
        <Router>
          <ScrollToTop />
          <Routes>
            <Route element={<ShopLayout />}>
              <Route index element={<ShopPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route element={<CheckoutLayout />}>
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="checkout/complete" element={<ReceiptPage />} />
            </Route>
            <Route path="dashboard" element={<DashboardLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="payments" element={<WorkspacePage />} />
              {/* Trends was folded into Overview; old links land there */}
              <Route path="trends" element={<Navigate to="/dashboard" replace />} />
              <Route path="convert" element={<ConvertPage />} />
            </Route>
          </Routes>
        </Router>
      </CartProvider>
      </SettingsProvider>
    </ThemeProvider>
  )
}

/** Outside the dashboard (which scrolls up after its page swap), start each new page at the top. */
function ScrollToTop() {
  const { pathname, hash, state } = useLocation()
  const toSection = Boolean((state as { section?: string } | null)?.section)
  useEffect(() => {
    if (hash || toSection || pathname.startsWith('/dashboard')) return
    window.scrollTo({ top: 0 })
  }, [pathname, hash, toSection])
  return null
}
