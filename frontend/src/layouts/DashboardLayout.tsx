import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "../lib/motion";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useOutlet } from "react-router-dom";
import {
  ChartIcon,
  CheckIcon,
  GridIcon,
  ListIcon,
  RefreshIcon,
  StoreIcon,
  SwapIcon,
} from "../components/Icons";
import { Logo } from "../components/Logo";
import { Spinner } from "../components/Spinner";
import { ThemeToggle } from "../components/ThemeToggle";
import { SettingsButton } from "../components/SettingsSheet";
import { DashboardDataProvider, useDashboardData } from "../lib/DashboardData";

const RAIL_KEY = "lumora.rail";

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(RAIL_KEY) === "collapsed";
    } catch {
      return false;
    }
  });
  const [refreshing, setRefreshing] = useState(false);
  useKeyboardOpen();

  useEffect(() => {
    try {
      localStorage.setItem(RAIL_KEY, collapsed ? "collapsed" : "open");
    } catch {
      /* private mode: keep it for this visit only */
    }
  }, [collapsed]);
  return (
    <DashboardDataProvider>
      <div className={`desk ${collapsed ? "is-collapsed" : ""} nav-dock`}>
        <Rail />
        <Dock />
        <RailEdge collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        <div className={`desk-main ${refreshing ? "is-refreshing" : ""}`}>
          <TopBar onRefreshing={setRefreshing} />
          <main className="desk-content">
            <PageSwap />
          </main>
        </div>
      </div>
    </DashboardDataProvider>
  );
}

function Rail() {
  const { pathname } = useLocation();
  const onPayments = pathname.startsWith("/dashboard/payments");
  return (
    <aside className="rail">
      <div className="rail-head">
        <Link to="/dashboard" className="rail-brand" aria-label="Dashboard overview">
          <Logo />
        </Link>
      </div>
      <nav className="rail-nav" aria-label="Dashboard">
        <NavLink to="/dashboard" end title="Overview">
          <GridIcon width={18} height={18} />{" "}
          <span className="rail-label">Overview</span>
        </NavLink>
        <NavLink
          to="/dashboard/payments"
          className={onPayments ? "active" : ""}
          title="Payments"
        >
          <ListIcon width={18} height={18} />{" "}
          <span className="rail-label">Payments</span>
        </NavLink>
        <NavLink to="/dashboard/trends" title="Trends">
          <ChartIcon width={18} height={18} />{" "}
          <span className="rail-label">Trends</span>
        </NavLink>
        <NavLink to="/dashboard/convert" title="Convert">
          <SwapIcon width={18} height={18} />{" "}
          <span className="rail-label">Convert</span>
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

const DOCK = [
  { to: "/dashboard", label: "Overview", Icon: GridIcon, end: true },
  { to: "/dashboard/payments", label: "Payments", Icon: ListIcon, end: false },
  { to: "/dashboard/trends", label: "Trends", Icon: ChartIcon, end: false },
  { to: "/dashboard/convert", label: "Convert", Icon: SwapIcon, end: false },
  { to: "/", label: "Store", Icon: StoreIcon, end: true },
] as const;

/**
 * Phones: the menu as a liquid glass dock at the bottom, in easy reach of a thumb.
 * A drop of ember glides to the page you are on.
 */
function Dock() {
  const { pathname } = useLocation();
  const at = Math.max(
    0,
    DOCK.findIndex((d) => (d.end ? pathname === d.to || pathname === `${d.to}/` : pathname.startsWith(d.to))),
  );
  return (
    <nav className="dock" aria-label="Dashboard, phone" style={{ ["--at" as string]: at }}>
      <span className="dock-drop" aria-hidden="true" />
      {DOCK.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} className="dock-item">
          <Icon width={20} height={20} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}


/**
 * The collapse handle: a round button riding the sidebar's edge, beside the logo, so it is
 * always in the same easy place. The [ key does the same.
 */
function RailEdge({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "[" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      onToggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onToggle]);
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  return (
    <button
      type="button"
      className="rail-edge"
      onClick={onToggle}
      aria-expanded={collapsed ? false : true}
      aria-label={label}
      aria-keyshortcuts="["
      data-tip={label}
    >
      <ChevronLeftIcon />
      <kbd aria-hidden="true">[</kbd>
    </button>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function TopBar({ onRefreshing }: { onRefreshing: (on: boolean) => void }) {
  const { reload, loading, payments } = useDashboardData();
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  // A refresh keeps spinning for at least a beat, then says it's done, so it never just blinks.
  const [phase, setPhase] = useState<"idle" | "spinning" | "done">("idle");
  const refresh = async () => {
    if (phase === "spinning") return;
    setPhase("spinning");
    onRefreshing(true);
    await Promise.all([reload(), new Promise((r) => setTimeout(r, reduce ? 0 : 700))]);
    setPhase("done");
    onRefreshing(false);
    window.setTimeout(() => setPhase("idle"), 1600);
  };
  const busy = phase === "spinning" || (loading && !payments);
  const title = pathname.startsWith("/dashboard/convert")
    ? "Convert"
    : pathname.startsWith("/dashboard/trends")
    ? "Trends"
    : pathname.startsWith("/dashboard/payments")
      ? "Payments"
      : "Overview";
  return (
    <div className="desk-top">
      <h1>{title}</h1>
      <div className="desk-actions">
        <motion.button
          className={`quiet-btn refresh-btn ${phase === "done" ? "is-done" : ""}`}
          onClick={refresh}
          disabled={busy}
          aria-label="Refresh payments"
          whileTap={reduce ? undefined : { scale: 0.94 }}
          transition={{ layout: { type: "spring", stiffness: 400, damping: 32 } }}
        >
          <span className="refresh-icon">
            {phase === "done" ? (
              <CheckIcon width={15} height={15} />
            ) : busy ? (
              <Spinner size={18} label="Refreshing payments" />
            ) : (
              <RefreshIcon width={15} height={15} />
            )}
          </span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={phase === "done" ? "done" : busy ? "busy" : "idle"}
              className="hide-sm"
              initial={reduce ? false : { y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? undefined : { y: -8, opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {phase === "done" ? "Up to date" : busy ? (payments ? "Refreshing" : "Loading") : "Refresh"}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <ThemeToggle />
        <SettingsButton />
      </div>
      <span className={`refresh-bar ${phase === "spinning" ? "is-on" : ""}`} aria-hidden="true" />
      <span className="sr-only" role="status">
        {phase === "done" ? "Payments are up to date" : ""}
      </span>
    </div>
  );
}

/**
 * Pages rise and fade in when you move around the dashboard. The old page leaves at once,
 * so a switch can never wait on an animation that didn't finish.
 */
function PageSwap() {
  const outlet = useOutlet();
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return (
    <motion.div
      key={pathname}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
    >
      {outlet}
    </motion.div>
  );
}

/** Typing fields that bring up the phone keyboard (not sliders, boxes or buttons). */
const TYPES = /^(text|search|email|tel|url|number|password|)$/;
const typesText = (t: EventTarget | null) =>
  t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && TYPES.test(t.type));

/**
 * Marks the page while a phone's keyboard is up (a text field has focus on a touch screen),
 * so the glass dock can step aside instead of sitting on top of the fields.
 */
export function useKeyboardOpen() {
  useEffect(() => {
    const root = document.documentElement;
    const touch = () => window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const on = (e: FocusEvent) => {
      if (touch() && typesText(e.target)) root.classList.add("kb-open");
    };
    const off = (e: FocusEvent) => {
      if (!typesText(e.relatedTarget)) root.classList.remove("kb-open");
    };
    document.addEventListener("focusin", on);
    document.addEventListener("focusout", off);
    return () => {
      document.removeEventListener("focusin", on);
      document.removeEventListener("focusout", off);
      root.classList.remove("kb-open");
    };
  }, []);
}
