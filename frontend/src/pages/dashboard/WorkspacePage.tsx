import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchIcon } from "../../components/Icons";
import { StatusText } from "../../components/StatusText";
import { PaymentRecord } from "../../components/dashboard/PaymentRecord";
import { CountUp } from "../../components/motion/CountUp";
import { useDashboardData } from "../../lib/DashboardData";
import { formatDate, itemsSummary } from "../../lib/format";
import { formatMoney } from "../../lib/money";
import type { Payment } from "../../lib/types";
import {
  OUTCOMES,
  PERIODS,
  inPeriod,
  matchesQuery,
  outcomeFromParam,
  totals,
  type Outcome,
  type Period,
} from "../../lib/workspace";

const PAGE = 40;

/**
 * The dashboard opens on the work itself: the payments list, with the selected
 * payment and its refund tool beside it. The sentence above always adds up to the rows below.
 */
export function WorkspacePage() {
  const { payments, error, replace } = useDashboardData();
  const [params, setParams] = useSearchParams();
  const [period, setPeriod] = useState<Period>("7d");
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const [shown, setShown] = useState(PAGE);
  const [done, setDone] = useState<string | null>(null);
  const recordRef = useRef<HTMLDivElement>(null);

  const outcome = outcomeFromParam(params.get("status"));
  const pickedId = params.get("id");
  const queryParam = params.get("q");

  useEffect(() => {
    if (queryParam !== null) setQuery(queryParam);
  }, [queryParam]);
  useEffect(() => setShown(PAGE), [period, outcome, query]);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const scoped = useMemo(
    () => (payments ? inPeriod(payments, period) : []),
    [payments, period],
  );
  const rows = useMemo(() => {
    const match = OUTCOMES.find((o) => o.value === outcome)!.match;
    return scoped.filter((p) => match(p.status) && matchesQuery(p, query));
  }, [scoped, outcome, query]);
  const sum = totals(rows);
  const counts = useMemo(
    () =>
      Object.fromEntries(
        OUTCOMES.map((o) => [
          o.value,
          scoped.filter((p) => o.match(p.status)).length,
        ]),
      ),
    [scoped],
  ) as Record<Outcome, number>;
  const failedInScope = counts.failed;

  const selected: Payment | undefined =
    (pickedId ? payments?.find((p) => p.id === pickedId) : undefined) ??
    rows[0];

  const pick = (id: string) => {
    setParam("id", id);
    setDone(null);
    requestAnimationFrame(() =>
      recordRef.current?.focus({ preventScroll: true }),
    );
    if (window.matchMedia("(max-width: 900px)").matches)
      window.scrollTo({ top: 0 });
  };

  const periodLabel = PERIODS.find(
    (p) => p.value === period,
  )!.label.toLowerCase();
  const scopeWords =
    period === "today"
      ? "today"
      : period === "all"
        ? "so far"
        : `in the last ${periodLabel}`;

  return (
    <div className={`workspace ${pickedId ? "picked" : ""}`}>
      <div className="scope">
        <div className="scope-row">
          <div className="seg" role="radiogroup" aria-label="Period">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                role="radio"
                aria-checked={period === p.value}
                onClick={() => setPeriod(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <label className="find">
            <SearchIcon width={16} height={16} />
            <input
              type="search"
              placeholder="Name, email, amount or ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search payments"
            />
          </label>
        </div>

        <div className="outcomes" role="tablist" aria-label="Show">
          {OUTCOMES.map((o) => (
            <button
              key={o.value}
              role="tab"
              aria-selected={outcome === o.value}
              onClick={() =>
                setParam("status", o.value === "all" ? null : o.value)
              }
            >
              {o.label} <span className="num">{counts[o.value] ?? 0}</span>
            </button>
          ))}
        </div>

        {error && <p className="note bad">{error}</p>}

        {payments && (
          <p className="answer" aria-live="polite">
            {sum.count === 0 ? (
              <>
                No payments match {query ? `“${query}” ` : ""}
                {scopeWords}.
              </>
            ) : (
              <>
                <strong className="num"><CountUp value={sum.count} format={(n) => String(Math.round(n))} /></strong>{" "}
                {sum.count === 1 ? "payment" : "payments"} {scopeWords}.{" "}
                {sum.paidCount > 0 && (
                  <>
                    <strong className="num"><CountUp value={sum.received} format={(n) => formatMoney(Math.round(n))} /></strong>{" "}
                    came in
                    {sum.refunded > 0 ? (
                      <>
                        ,{" "}
                        <strong className="num">
                          <CountUp value={sum.refunded} format={(n) => formatMoney(Math.round(n))} />
                        </strong>{" "}
                        went back as refunds, so you kept{" "}
                        <strong className="num"><CountUp value={sum.kept} format={(n) => formatMoney(Math.round(n))} /></strong>
                        .
                      </>
                    ) : (
                      <> and nothing was refunded.</>
                    )}{" "}
                  </>
                )}
                {outcome !== "failed" && failedInScope > 0 && (
                  <button
                    className="inline-link"
                    onClick={() => setParam("status", "failed")}
                  >
                    {failedInScope} failed{" "}
                    {failedInScope === 1 ? "payment needs" : "payments need"} a
                    look
                  </button>
                )}
              </>
            )}
          </p>
        )}
      </div>

      <div className="split">
        <section className="list" aria-label="Payments">
          {payments === null ? (
            <div className="list-loading">
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} className="skeleton line" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="list-empty">
              <p>Nothing here for this period and filter.</p>
              <button
                className="inline-link"
                onClick={() => {
                  setQuery("");
                  setPeriod("all");
                  setParam("status", null);
                }}
              >
                Show all payments
              </button>
            </div>
          ) : (
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col" className="col-bought">
                    Bought
                  </th>
                  <th scope="col" className="right">
                    Amount
                  </th>
                  <th scope="col" className="col-status">
                    Status
                  </th>
                  <th scope="col" className="right col-date">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, shown).map((p, i) => {
                  const isSel = selected?.id === p.id;
                  return (
                    <tr
                      key={p.id}
                      className={isSel ? "sel" : ""}
                      style={{ "--row": Math.min(i, 14) } as CSSProperties}
                      aria-selected={isSel}
                      tabIndex={0}
                      onClick={() => pick(p.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          pick(p.id);
                        }
                      }}
                    >
                      <td>
                        <span className="who">
                          {p.customerName ?? p.customerEmail ?? "Guest"}
                        </span>
                        <span className="who-sub">{p.customerEmail ?? ""}</span>
                      </td>
                      <td className="col-bought truncate">
                        {itemsSummary(p.items)}
                      </td>
                      <td className="right num amt">
                        {formatMoney(p.amountTotal, p.currency)}
                        {p.status === "PARTIALLY_REFUNDED" && (
                          <span className="amt-sub">
                            −{formatMoney(p.amountRefunded, p.currency)}
                          </span>
                        )}
                        <span className="amt-status">
                          <StatusText status={p.status} />
                        </span>
                      </td>
                      <td className="col-status">
                        <StatusText status={p.status} />
                      </td>
                      <td className="right nowrap muted col-date">
                        {formatDate(p.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {rows.length > shown && (
            <button className="more" onClick={() => setShown((n) => n + PAGE)}>
              Show {Math.min(PAGE, rows.length - shown)} more of{" "}
              {rows.length - shown}
            </button>
          )}
        </section>

        <div className="record-wrap" ref={recordRef} tabIndex={-1}>
          {done && (
            <p className="note ok" role="status">
              {done}
            </p>
          )}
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
            payments && (
              <p className="record-empty">Pick a payment to see its details.</p>
            )
          )}
        </div>
      </div>
    </div>
  );
}
