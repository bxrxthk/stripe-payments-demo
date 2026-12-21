import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { CartProvider } from './lib/CartContext'
import { PREVIEW } from './lib/env'
import { CancelPage } from './pages/CancelPage'
import { DashboardPage } from './pages/DashboardPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { StorePage } from './pages/StorePage'
import { SuccessPage } from './pages/SuccessPage'

// The static preview runs inside a frame, so it keeps routes in memory instead of the address bar.
const Router = PREVIEW ? MemoryRouter : BrowserRouter

export default function App() {
  return (
    <CartProvider>
      <Router>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<StorePage />} />
            <Route path="checkout/success" element={<SuccessPage />} />
            <Route path="checkout/cancel" element={<CancelPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Router>
    </CartProvider>
  )
}
