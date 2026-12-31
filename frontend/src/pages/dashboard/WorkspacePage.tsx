import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "../../lib/motion";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchIcon, XIcon } from "../../components/Icons";
import { ProductArt } from "../../components/ProductArt";
import { STATUS_LABELS, STATUS_TONES } from "../../components/StatusBadge";
import { PaymentRecord } from "../../components/dashboard/PaymentRecord";
import { Flow } from "../../components/motion/Flow";
import { SuccessTick } from "../../components/motion/SuccessTick";
import { CoinLoader } from "../../components/Spinner";
import { chipScrollTarget, hiddenSides } from "../../lib/chipScroll";
import { useDisplayMoney } from "../../lib/settings";
import { accentFor } from "../../lib/accents";
import { useDashboardData } from "../../lib/DashboardData";
import { isPaid } from "../../lib/dashboard";
import { cardLabel } from "../../lib/format";
import { formatMoney } from "../../lib/money";
import type { Payment } from "../../lib/types";
import {
  OUTCOMES,
  PERIODS,
  inPeriod,
  matchesQuery,
  headline,
  outcomeFromParam,
  totals,
  type Outcome,
  type Period,
} from "../../lib/workspace";

const PAGE = 40;
const SHORT: Record<Period, string> = { today: "Today", "7d": "7d", "30d": "30d", all: "All" };
const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const dayName = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

/**
 * Payments: what you kept in the period set big, the list grouped by day, and the selected
 * payment with its refund beside it. Every figure on top adds up to the rows below.
 */
export function WorkspacePage() {
  const { payments, error, replace } = useDashboardData();
  const [params, setParams] = useSearchParams();
  const [period, setPeriod] = useState<Period>("7d");
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [shown, setShown] = useState(PAGE);
  const [done, setDone] = useState<string | null>(null);
  const recordRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const dm = useDisplayMoney();

  const outcome = outcomeFromParam(params.get("status"));
  const pickedId = params.get("id");
  const queryParam = params.get("q");

  useEffect(() => {
    if (queryParam !== null) setQuery(queryParam);
  }, [queryParam]);
  useEffect(() => setShown(PAGE), [period, outcome, query]);

  // The chip row follows the filter, whatever changed it (the bar, a chip, "Need a look", the
  // address, Back): it slides sideways, and only sideways, until the picked chip is in full view.
  const chipsRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const row = chipsRef.current;
    if (!row) return;
    const chip = row.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!chip) return;
    const left = chipScrollTarget({
      rowWidth: row.clientWidth,
      scrollWidth: row.scrollWidth,
      scrollLeft: row.scrollLeft,
      chipLeft: chip.offsetLeft,
      chipWidth: chip.offsetWidth,
      first: chip === row.firstElementChild,
    });
    if (left !== null) row.scrollTo?.({ left, behavior: reduce ? "auto" : "smooth" });
  }, [outcome, reduce]);
  useEffect(() => {
    const row = chipsRef.current;
    if (!row) return;
    const read = () => {
      const h = hiddenSides(row.scrollLeft, row.clientWidth, row.scrollWidth);
      setEdges((e) => (e.left === h.left && e.right === h.right ? e : h));
    };
    read();
    row.addEventListener("scroll", read, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(read) : null;
    ro?.observe(row);
    return () => {
      row.removeEventListener("scroll", read);
      ro?.disconnect();
    };
  }, []);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const scoped = useMemo(() => (payments ? inPeriod(payments, period) : []), [payments, period]);
  const rows = useMemo(() => {
    const match = OUTCOMES.find((o) => o.value === outcome)!.match;
    return scoped
      .filter((p) => match(p.status) && matchesQuery(p, query))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [scoped, outcome, query]);
  // The cards and the outcome bar describe the whole period, whatever the filter or search, so they
  // stay as context; the big amount follows the status filter; search narrows only the list.
  const sum = useMemo(() => totals(scoped), [scoped]);
  const head = useMemo(() => headline(scoped, outcome), [scoped, outcome]);
  const counts = useMemo(
    () => Object.fromEntries(OUTCOMES.map((o) => [o.value, scoped.filter((p) => o.match(p.status)).length])),
    [scoped],
  ) as Record<Outcome, number>;
  const groups = useMemo(() => byDay(rows.slice(0, shown)), [rows, shown]);

  const selected: Payment | undefined = (pickedId ? payments?.find((p) => p.id === pickedId) : undefined) ?? rows[0];

  const pick = (id: string) => {
    setParam("id", id);
    setDone(null);
    requestAnimationFrame(() => recordRef.current?.focus({ preventScroll: true }));
    if (window.matchMedia("(max-width: 900px)").matches) window.scrollTo({ top: 0 });
  };
  const clearAll = () => {
    setQuery("");
    setPeriod("all");
    const next = new URLSearchParams(params);
    next.delete("status");
    next.delete("q");
    setParams(next, { replace: true });
  };

  const scopeWords =
    period === "today" ? "today" : period === "all" ? "so far" : `in the last ${PERIODS.find((p) => p.value === period)!.label.toLowerCase()}`;

  if (error) return <p className="note bad">{error}</p>;
  if (!payments) return <CoinLoader text="Counting your payments" />;

  // The outcome bar: how the period's payments ended, each part a filter.
  const parts = OUTCOMES.filter((o) => o.value !== "all" && counts[o.value] > 0);

  return (
    <div className={`py ${pickedId ? "picked" : ""}`}>
      <motion.section
        className="tile py-hero"
        aria-label="Summary"
        initial={reduce ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
      >
        <div className="py-hero-top">
          <span className="ov-lede">
            <span className={`live tone-${outcome}`} aria-hidden="true" /> {head.label}, {scopeWords}
          </span>
          <div className="ov-seg" role="radiogroup" aria-label="Period">
            {PERIODS.map((p) => (
              <button key={p.value} role="radio" aria-checked={period === p.value} aria-label={p.label} onClick={() => setPeriod(p.value)}>
                {period === p.value && <motion.span layoutId="py-seg-pill" className="ov-seg-pill" transition={spring} />}
                <span>{SHORT[p.value]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="py-hero-body">
          <p className="py-money num" aria-live="polite">
            <Flow value={dm.cents(head.amount)} currency={dm.code} locale={dm.locale} cents />
          </p>
          <dl className="py-stats">
            <div>
              <dt>Came in</dt>
              <dd className="num">
                <Flow value={dm.cents(sum.received)} currency={dm.code} locale={dm.locale} cents />
              </dd>
              <small>
                {sum.paidCount} paid {sum.paidCount === 1 ? "payment" : "payments"}
              </small>
            </div>
            <div>
              <dt>Refunded</dt>
              <dd className="num">
                {sum.refunded > 0 && "−"}
                <Flow value={dm.cents(sum.refunded)} currency={dm.code} locale={dm.locale} cents />
              </dd>
              <small>{sum.refunded > 0 ? "Back to customers" : "Nothing went back"}</small>
            </div>
            <div className={counts.failed > 0 ? "is-alert" : ""}>
              <dt>Failed</dt>
              <dd className="num">
                <Flow value={counts.failed} kind="count" />
              </dd>
              {counts.failed > 0 && outcome !== "failed" ? (
                <button type="button" className="py-stat-link" onClick={() => setParam("status", "failed")}>
                  {counts.failed === 1 ? "Needs a look" : "Need a look"}
                </button>
              ) : (
                <small>{counts.failed > 0 ? "Shown below" : "All went through"}</small>
              )}
            </div>
          </dl>
        </div>

        {parts.length > 0 && (
          <div className="py-bar" aria-label={`How the ${scoped.length} payments ${scopeWords} ended`} role="group">
            {parts.map((o) => (
              <button
                key={o.value}
                type="button"
                className={`py-bar-part part-${o.value} ${outcome === o.value ? "on" : ""}`}
                style={{ flexGrow: counts[o.value] }}
                onClick={() => setParam("status", outcome === o.value ? null : o.value)}
                aria-label={`${o.label}: ${counts[o.value]}. ${outcome === o.value ? "Show all" : "Show only these"}`}
                data-tip={`${o.label}: ${counts[o.value]}`}
                data-tip-sub={outcome === o.value ? 'Tap to show all' : 'Tap to show only these'}
                data-tip-touch
              />
            ))}
          </div>
        )}
      </motion.section>

      <div className="py-tools">
        <div
          className={`py-outcomes ${edges.left ? "fade-l" : ""} ${edges.right ? "fade-r" : ""}`}
          role="tablist"
          aria-label="Show"
          ref={chipsRef}
        >
          {OUTCOMES.map((o) => (
            <button
              key={o.value}
              role="tab"
              aria-selected={outcome === o.value}
              onClick={() => setParam("status", o.value === "all" ? null : o.value)}
            >
              {outcome === o.value && <motion.span layoutId="py-out-pill" className="py-out-pill" transition={spring} />}
              <span className={`py-out-dot part-${o.value}`} aria-hidden="true" />
              <span>{o.label}</span>
              <span className="py-out-num num">{counts[o.value] ?? 0}</span>
            </button>
          ))}
        </div>
        <label className="py-find">
          <SearchIcon width={17} height={17} />
          <input
            type="search"
            placeholder="Name, email, amount or ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search payments"
          />
          {query && (
            <button type="button" className="py-find-clear" onClick={() => setQuery("")} aria-label="Clear search" data-tip="Clear">
              <XIcon width={14} height={14} />
            </button>
          )}
        </label>
      </div>

      <div className="py-split">
        <section className="tile py-list" aria-label="Payments">
          {rows.length === 0 ? (
            <div className="py-empty">
              <p className="py-empty-title">Nothing here</p>
              <p>No payments match {query ? `“${query}” ` : ""}{scopeWords}.</p>
              <button className="py-pill-btn" onClick={clearAll}>
                Show all payments
              </button>
            </div>
          ) : (
            <motion.div
              key={`${period}-${outcome}-${query.trim()}`}
              className="py-list-body"
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            >
              {groups.map((g, gi) => (
                <div className="py-day" key={g.key} role="group" aria-label={g.label}>
                  <div className="py-day-head">
                    <span className="py-day-name">{g.label}</span>
                    <span className="py-day-sum">
                      {g.count} {g.count === 1 ? "payment" : "payments"}
                      {g.kept > 0 && (
                        <>
                          {" · "}
                          <b className="num">{formatMoney(g.kept)}</b> kept
                        </>
                      )}
                    </span>
                  </div>
                  <ul className="py-rows">
                    {g.items.map((p, i) => (
                      <Row
                        key={p.id}
                        p={p}
                        index={Math.min(gi * 3 + i, 16)}
                        selected={selected?.id === p.id}
                        onPick={() => pick(p.id)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
              {rows.length > shown && (
                <button className="py-more" onClick={() => setShown((n) => n + PAGE)}>
                  Show {Math.min(PAGE, rows.length - shown)} more of {rows.length - shown}
                </button>
              )}
            </motion.div>
          )}
        </section>

        <div className="py-record-wrap" ref={recordRef} tabIndex={-1}>
          <AnimatePresence>
            {done && (
              <motion.p
                className="py-done"
                role="status"
                initial={reduce ? false : { opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                <SuccessTick size={30} />
                <span>{done}</span>
              </motion.p>
            )}
          </AnimatePresence>
          {selected ? (
            <PaymentRecord
              key={selected.id}
              payment={selected}
              onBack={() => setParam("id", null)}
              onRefunded={(updated, amount) => {
                replace(updated);
                setDone(
                  `Refund sent. ${formatMoney(amount, updated.currency)} is on its way back to ${updated.customerName ?? "the customer"}.`,
                );
              }}
            />
          ) : (
            <p className="tile py-record-empty">Pick a payment to see its details.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ p, index, selected, onPick }: { p: Payment; index: number; selected: boolean; onPick: () => void }) {
  const who = p.customerName ?? p.customerEmail ?? "Guest";
  const art = p.items.slice(0, 3);
  const more = p.items.length - art.length;
  const units = p.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <li style={{ "--row": index } as CSSProperties}>
      <button type="button" className={`py-row ${selected ? "sel" : ""}`} onClick={onPick} aria-current={selected || undefined}>
        {selected && <motion.span layoutId="py-row-sel" className="py-row-sel" transition={spring} aria-hidden="true" />}
        <span className="feed-av" aria-hidden="true">
          {initials(who)}
        </span>
        <span className="py-who">
          <span className="py-name" data-tip-clip>{who}</span>
          <small data-tip-clip>{p.customerName && p.customerEmail ? p.customerEmail : (cardLabel(p.cardBrand, p.cardLast4) ?? "Guest checkout")}</small>
        </span>
        <span className="py-goods" aria-label={`${units} ${units === 1 ? "item" : "items"}: ${p.items.map((i) => i.name).join(", ")}`}>
          <span className="py-thumbs" aria-hidden="true">
            {art.map((i) => (
              <span key={i.productId} className="py-thumb">
                <ProductArt productId={i.productId} accent={accentFor(i.productId)} />
              </span>
            ))}
            {more > 0 && <span className="py-thumb py-thumb-more">+{more}</span>}
          </span>
          <span className="py-goods-name" data-tip-clip>{p.items[0]?.name ?? "No items"}</span>
        </span>
        <span className="py-time num">{time.format(new Date(p.createdAt))}</span>
        <span className="py-right">
          <span className={`py-amt num ${isPaid(p) ? "" : "is-off"}`}>
            {formatMoney(p.amountTotal, p.currency)}
          </span>
          <span className={`feed-status tone-${STATUS_TONES[p.status]}`}>
            {STATUS_LABELS[p.status]}
            {p.status === "PARTIALLY_REFUNDED" && ` −${formatMoney(p.amountRefunded, p.currency)}`}
          </span>
        </span>
      </button>
    </li>
  );
}

function initials(who: string) {
  return who
    .replace(/@.*/, "")
    .split(/[\s._-]+/)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .slice(0, 2)
    .join("");
}

interface Day {
  key: string;
  label: string;
  count: number;
  kept: number;
  items: Payment[];
}

/** Rows grouped under their day, newest first: Today, Yesterday, then dates. */
function byDay(rows: Payment[], now = new Date()): Day[] {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const out: Day[] = [];
  for (const p of rows) {
    const d = new Date(p.createdAt);
    d.setHours(0, 0, 0, 0);
    const key = d.toISOString();
    let g = out[out.length - 1];
    if (!g || g.key !== key) {
      const ago = Math.round((today.getTime() - d.getTime()) / 86_400_000);
      g = { key, label: ago === 0 ? "Today" : ago === 1 ? "Yesterday" : dayName.format(d), count: 0, kept: 0, items: [] };
      out.push(g);
    }
    g.count++;
    if (isPaid(p)) g.kept += p.amountTotal - p.amountRefunded;
    g.items.push(p);
  }
  return out;
}
