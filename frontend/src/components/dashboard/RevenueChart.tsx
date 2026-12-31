import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { DayPoint } from "../../lib/dashboard";
import { useDisplayMoney } from "../../lib/settings";
import { tip } from "../Tooltip";

const dayFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const longFmt = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});

function compact(cents: number): string {
  const dollars = cents / 100;
  if (dollars >= 1000)
    return `$${(dollars / 1000).toFixed(dollars >= 10_000 ? 0 : 1)}k`;
  return `$${Math.round(dollars)}`;
}

function niceMax(value: number): number {
  if (value <= 0) return 10_000;
  const pow = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= value / 4)! * pow;
  return step * 4;
}

/** Daily gross volume as an area chart with a crosshair tooltip, plus an accessible table view. */
export type ChartKind = "line" | "bars";

export function RevenueChart({
  points,
  height = 240,
  kind: kindProp,
  onKind,
}: {
  points: DayPoint[];
  height?: number;
  /** Line or bars. Pass it with onKind to share the choice between two charts. */
  kind?: ChartKind;
  onKind?: (k: ChartKind) => void;
}) {
  const dm = useDisplayMoney();
  const tick = (cents: number) =>
    dm.converted
      ? new Intl.NumberFormat(dm.locale, { style: "currency", currency: dm.code, notation: "compact", maximumFractionDigits: 1 }).format(dm.cents(cents) / 100)
      : compact(cents);
  const [ownKind, setOwnKind] = useState<ChartKind>("bars");
  const kind = kindProp ?? ownKind;
  const setKind = onKind ?? setOwnKind;
  const bars = kind === "bars";
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) =>
      setWidth(Math.max(200, entry.contentRect.width)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [asTable]);


  const pad = { top: 16, right: 12, bottom: 28, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = niceMax(Math.max(...points.map((p) => p.gross)));
  const band = innerW / Math.max(1, points.length);
  const barW = Math.max(3, Math.min(28, band * 0.62));
  const x = (i: number) =>
    bars
      ? pad.left + (i + 0.5) * band
      : pad.left +
        (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const line = points
    .map(
      (p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.gross).toFixed(1)}`,
    )
    .join(" ");
  const area = `${line} L${x(points.length - 1)},${pad.top + innerH} L${x(0)},${pad.top + innerH} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const labelEvery = Math.ceil(
    points.length / Math.max(2, Math.floor(innerW / 70)),
  );

  function onMove(e: PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - rect.left) / rect.width;
    const i = bars
      ? Math.floor(rel * points.length)
      : Math.round(rel * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  }

  const h = hover !== null ? points[hover] : null;

  // The day under the pointer shows in Lumora's shared tooltip, pointing at its bar or point.
  const tipId = useRef(`chart-${Math.random().toString(36).slice(2)}`);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || hover === null || !h) return tip.hide(tipId.current);
    const box = el.getBoundingClientRect();
    const top = box.top + (bars ? pad.top + innerH - Math.max(h.gross > 0 ? 2 : 0, pad.top + innerH - y(h.gross)) : y(h.gross));
    const left = box.left + x(hover) - (bars ? barW / 2 : 4);
    const w = bars ? barW : 8;
    const rect = { left, top: top - (bars ? 0 : 4), width: w, height: bars ? 2 : 8, right: left + w, bottom: top + (bars ? 2 : 4) } as DOMRect;
    tip.showAt(rect, {
      text: longFmt.format(h.date),
      sub: `${dm.text(h.gross)} · ${h.count} ${h.count === 1 ? "payment" : "payments"}`,
      side: "top",
      owner: tipId.current,
    });
  });
  useEffect(() => () => tip.hide(tipId.current), []);

  return (
    <div className="chart">
      <div className="chart-tools">
        {!asTable && (
          <div className={`chart-kind is-${kind}`} role="radiogroup" aria-label="Chart style">
            {(["bars", "line"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
              >
                <span>{k === "bars" ? "Bars" : "Line"}</span>
              </button>
            ))}
          </div>
        )}
        <button
          className="link-btn small"
          onClick={() => setAsTable((t) => !t)}
        >
          {asTable ? "Show chart" : "Show as table"}
        </button>
      </div>
      {asTable ? (
        <div className="chart-table-wrap">
          <table className="mini-table">
            <thead>
              <tr>
                <th>Day</th>
                <th className="right">Payments</th>
                <th className="right">Gross volume</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.date.toISOString()}>
                  <td>{dayFmt.format(p.date)}</td>
                  <td className="right num">{p.count}</td>
                  <td className="right num">{dm.text(p.gross)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={wrapRef} className="chart-canvas">
          <svg
            width={width}
            height={height}
            role="img"
            aria-label="Daily gross volume"
          >
            <defs>
              <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--brand)" stopOpacity="0.2" />
                <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={y(t)}
                  y2={y(t)}
                  className="grid"
                />
                <text
                  x={pad.left - 10}
                  y={y(t)}
                  className="axis"
                  textAnchor="end"
                  dominantBaseline="middle"
                >
                  {tick(t)}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              i === points.length - 1 ||
              (i % labelEvery === 0 &&
                points.length - 1 - i >= Math.ceil(labelEvery * 0.6)) ? (
                <text
                  key={i}
                  x={x(i)}
                  y={height - 8}
                  className="axis"
                  textAnchor={
                    i === 0
                      ? "start"
                      : i === points.length - 1
                        ? "end"
                        : "middle"
                  }
                >
                  {dayFmt.format(p.date)}
                </text>
              ) : null,
            )}
            {bars ? (
              <g className="bars" key={`bars-${points.length}`}>
                {points.map((p, i) => {
                  const top = y(p.gross);
                  const hgt = Math.max(p.gross > 0 ? 2 : 0, pad.top + innerH - top);
                  return (
                    <rect
                      key={i}
                      x={x(i) - barW / 2}
                      y={pad.top + innerH - hgt}
                      width={barW}
                      height={hgt}
                      rx={Math.min(6, barW / 2)}
                      className={`bar ${i === points.length - 1 ? "is-today" : ""} ${hover === i ? "is-hover" : ""}`}
                      style={{ "--bar": i } as CSSProperties}
                    />
                  );
                })}
              </g>
            ) : (
              <>
                <path d={area} fill="url(#area-fill)" className="area-in" />
                <path d={line} className="series line-in" />
              </>
            )}
            {!bars && points.length > 0 && (
              <g className="live-dot" aria-hidden="true">
                <circle cx={x(points.length - 1)} cy={y(points[points.length - 1].gross)} r="9" className="live-ping" />
                <circle cx={x(points.length - 1)} cy={y(points[points.length - 1].gross)} r="4.5" className="live-core" />
              </g>
            )}
            {h && hover !== null && (
              <g>
                {!bars && (
                  <line
                    x1={x(hover)}
                    x2={x(hover)}
                    y1={pad.top}
                    y2={pad.top + innerH}
                    className="crosshair"
                  />
                )}
                {!bars && <circle cx={x(hover)} cy={y(h.gross)} r="5" className="dot" />}
              </g>
            )}
            <rect
              x={pad.left}
              y={pad.top}
              width={innerW}
              height={innerH}
              fill="transparent"
              onPointerMove={onMove}
              onPointerLeave={(e) => {
                // A finger lifts as it taps: keep the day's value up for a moment
                if (e.pointerType === "touch") window.setTimeout(() => setHover(null), 2600);
                else setHover(null);
              }}
            />
          </svg>
        </div>
      )}
    </div>
  );
}
