import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ChartIcon,
  ListIcon,
  RefreshIcon,
  StoreIcon,
} from "../components/Icons";
import { Logo } from "../components/Logo";
import { Spinner } from "../components/Spinner";
import { ThemeToggle } from "../components/ThemeToggle";
import { DashboardDataProvider, useDashboardData } from "../lib/DashboardData";
import { PREVIEW } from "../lib/env";
import { PreviewBanner } from "./ShopLayout";

export function DashboardLayout() {
  return (
    <DashboardDataProvider>
      {PREVIEW && <PreviewBanner />}
      <div className="desk">
        <Rail />
        <div className="desk-main">
          <TopBar />
          <main className="desk-content page-enter">
            <Outlet />
          </main>
        </div>
      </div>
    </DashboardDataProvider>
  );
}

function Rail() {
  const { pathname } = useLocation();
  const onPayments =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/payments");
  return (
    <aside className="rail">
      <Link to="/dashboard" className="rail-brand" aria-label="Payments">
        <Logo />
      </Link>
      <nav className="rail-nav" aria-label="Dashboard">
        <NavLink
          to="/dashboard"
          className={onPayments ? "active" : ""}
          end
          title="Payments"
        >
          <ListIcon width={18} height={18} />{" "}
          <span className="rail-label">Payments</span>
        </NavLink>
        <NavLink to="/dashboard/trends" title="Trends">
          <ChartIcon width={18} height={18} />{" "}
          <span className="rail-label">Trends</span>
        </NavLink>
        <NavLink to="/" end title="Storefront">
          <StoreIcon width={18} height={18} />{" "}
          <span className="rail-label">Storefront</span>
        </NavLink>
      </nav>
      <div className="rail-foot">
        <span>Lumora Inc.</span>
        <span className="muted">Test mode, no real money</span>
      </div>
    </aside>
  );
}

function TopBar() {
  const { reload, loading, payments } = useDashboardData();
  const { pathname } = useLocation();
  const title = pathname.startsWith("/dashboard/trends")
    ? "Trends"
    : "Payments";
  return (
    <div className="desk-top">
      <h1>{title}</h1>
      <div className="desk-actions">
        <button
          className="quiet-btn"
          onClick={reload}
          disabled={loading}
          aria-label="Refresh payments"
        >
          {loading ? (
            <Spinner size={14} />
          ) : (
            <RefreshIcon width={15} height={15} />
          )}
          <span className="hide-sm">{payments ? "Refresh" : "Loading"}</span>
        </button>
        <ThemeToggle />
      </div>
    </div>
  );
}
