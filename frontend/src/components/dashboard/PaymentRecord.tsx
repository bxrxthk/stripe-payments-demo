import { motion } from "motion/react";
import { useReducedMotion } from "../../lib/motion";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { api, ApiError } from "../../lib/api";
import { accentFor } from "../../lib/accents";
import { brandName, formatLongDate } from "../../lib/format";
import { formatMoney, parseMoneyInput } from "../../lib/money";
import type { Payment, RefundReason } from "../../lib/types";
import { ArrowLeftIcon, CheckIcon, CopyIcon } from "../Icons";
import { ProductArt } from "../ProductArt";
import { Spinner } from "../Spinner";
import { STATUS_LABELS, STATUS_TONES } from "../StatusBadge";
import { splitMoney } from "./Flair";

const REASONS: { value: RefundReason; label: string }[] = [
  { value: "requested_by_customer", label: "Customer asked" },
  { value: "duplicate", label: "Charged twice" },
  { value: "fraudulent", label: "Fraud" },
];
const HOLD_MS = 1200;
const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

/**
 * The selected payment: who paid and how much, what happened to it, what they bought,
 * and the refund, which shows its effect before it is sent and is held to send.
 */
export function PaymentRecord({
  payment: p,
  onRefunded,
  onBack,
}: {
  payment: Payment;
  onRefunded: (p: Payment, amount: number) => void;
  onBack: () => void;
}) {
  const reduce = useReducedMotion();
  const method = p.cardLast4 ? `${brandName(p.cardBrand)} ending ${p.cardLast4}` : null;
  const who = p.customerName ?? p.customerEmail ?? "Guest checkout";
  const kept = p.amountTotal - p.amountRefunded;
  const final = p.status === "REFUNDED" || p.status === "PARTIALLY_REFUNDED";

  return (
    <motion.article
      className="tile py-record"
      aria-labelledby="record-title"
      initial={reduce ? false : { opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
    >
      <button className="py-back" onClick={onBack}>
        <ArrowLeftIcon width={16} height={16} /> All payments
      </button>

      <header className="py-rec-head">
        <div className="py-rec-who">
          <span className="feed-av py-rec-av" aria-hidden="true">
            {who
              .replace(/@.*/, "")
              .split(/[\s._-]+/)
              .map((w) => w[0]?.toUpperCase() ?? "")
              .slice(0, 2)
              .join("")}
          </span>
          <span>
            <span className="py-rec-name">{who}</span>
            {p.customerName && p.customerEmail && <small>{p.customerEmail}</small>}
          </span>
          <span className={`feed-status tone-${STATUS_TONES[p.status]}`}>{STATUS_LABELS[p.status]}</span>
        </div>
        <h2 id="record-title" className="py-rec-amount num">
          <span className="sr-only">Payment of </span>
          {splitMoney(formatMoney(p.amountTotal, p.currency))}
        </h2>
        <p className="py-rec-sub">
          {formatLongDate(p.paidAt ?? p.createdAt)}
          {method && <> · {method}</>}
        </p>
        {p.status === "FAILED" && p.failureMessage && (
          <p className="py-rec-note bad">The bank said: {p.failureMessage}</p>
        )}
      </header>

      <Timeline p={p} />

      {p.refundableAmount > 0 ? (
        <RefundTool key={`${p.id}-${p.amountRefunded}`} payment={p} method={method} onRefunded={onRefunded} />
      ) : (
        p.amountRefunded > 0 && (
          <p className="py-rec-note">
            {formatMoney(p.amountRefunded, p.currency)} went back to the customer. Nothing is left to refund.
          </p>
        )
      )}

      <section className="py-rec-section">
        <h3>What they bought</h3>
        <ul className="py-items">
          {p.items.map((i) => (
            <li key={i.productId}>
              <span className="py-thumb lg" aria-hidden="true">
                <ProductArt productId={i.productId} accent={accentFor(i.productId)} />
              </span>
              <span className="py-item-name">
                {i.name}
                <small>
                  {i.quantity} × {formatMoney(i.unitAmount, p.currency)}
                </small>
              </span>
              <span className="num">{formatMoney(i.unitAmount * i.quantity, p.currency)}</span>
            </li>
          ))}
        </ul>
        <dl className="py-sums">
          <div>
            <dt>Tax</dt>
            <dd className="num">{formatMoney(p.taxAmount, p.currency)}</dd>
          </div>
          {p.amountRefunded > 0 && (
            <div>
              <dt>Refunded</dt>
              <dd className="num">−{formatMoney(p.amountRefunded, p.currency)}</dd>
            </div>
          )}
          <div className="total">
            <dt>{p.amountRefunded > 0 ? "You kept" : "Total"}</dt>
            <dd className="num">{formatMoney(final ? kept : p.amountTotal, p.currency)}</dd>
          </div>
        </dl>
      </section>

      <section className="py-rec-section">
        <h3>Details</h3>
        <dl className="py-facts">
          <div>
            <dt>Email</dt>
            <dd>{p.customerEmail ?? "Not given"}</dd>
          </div>
          <div>
            <dt>Paid with</dt>
            <dd>{method ?? "Not recorded"}</dd>
          </div>
          <div>
            <dt>Payment ID</dt>
            <dd>
              <Copyable text={p.paymentIntentId} label="payment ID" />
            </dd>
          </div>
          <div>
            <dt>Order</dt>
            <dd>
              <Copyable text={p.id} label="order ID" />
            </dd>
          </div>
        </dl>
      </section>
    </motion.article>
  );
}

/** What happened to the payment, in order, each step a lit dot on one line. */
function Timeline({ p }: { p: Payment }) {
  const steps: { label: string; at?: string; tone: "on" | "bad" | "off" }[] = [
    { label: "Checkout started", at: p.createdAt, tone: "on" },
  ];
  if (p.paidAt) steps.push({ label: `Paid ${formatMoney(p.amountTotal, p.currency)}`, at: p.paidAt, tone: "on" });
  if (p.status === "FAILED") steps.push({ label: "Payment failed", tone: "bad" });
  if (p.status === "CANCELED") steps.push({ label: "Canceled before paying", tone: "off" });
  if (p.status === "PENDING") steps.push({ label: "Waiting for the customer to pay", tone: "off" });
  if (p.amountRefunded > 0)
    steps.push({
      label: `${p.status === "REFUNDED" ? "Refunded in full" : "Part refunded"}, ${formatMoney(p.amountRefunded, p.currency)}`,
      tone: "on",
    });
  return (
    <ol className="py-line" aria-label="What happened">
      {steps.map((s, i) => (
        <li key={s.label} className={`t-${s.tone}`} style={{ ["--row" as string]: i }}>
          <span className="py-line-dot" aria-hidden="true" />
          <span className="py-line-text">{s.label}</span>
          {s.at && <time dateTime={s.at}>{formatLongDate(s.at)}</time>}
        </li>
      ))}
    </ol>
  );
}

function Copyable({ text, label }: { text: string | null; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(t);
  }, [copied]);
  if (!text) return <>—</>;
  return (
    <button
      type="button"
      className="py-copy mono"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {});
      }}
      aria-label={`Copy ${label} ${text}`}
      data-tip={copied ? 'Copied' : `Copy ${label}`}
    >
      <span className="truncate">{text}</span>
      {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
      <span className="sr-only" role="status">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}

function RefundTool({
  payment: p,
  method,
  onRefunded,
}: {
  payment: Payment;
  method: string | null;
  onRefunded: (p: Payment, amount: number) => void;
}) {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<"full" | "part">("full");
  const [text, setText] = useState("");
  const [reason, setReason] = useState<RefundReason>("requested_by_customer");
  const [busy, setBusy] = useState(false);
  const [holding, setHolding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const holdTimer = useRef<number | null>(null);
  // One key per attempt: a retried request after a timeout never refunds twice.
  const [key] = useState(() => crypto.randomUUID());

  useEffect(() => () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
  }, []);

  const max = p.refundableAmount;
  const typed = parseMoneyInput(text, p.currency);
  const amount = mode === "full" ? max : typed;
  const problem =
    mode === "part" && text !== ""
      ? typed === null
        ? "Type an amount like 12.50"
        : typed > max
          ? `That's more than the ${formatMoney(max, p.currency)} left`
          : null
      : null;
  const isSample = p.paymentIntentId?.startsWith("pi_demo_") ?? false;
  const ready = !busy && !isSample && amount !== null && amount > 0 && amount <= max;
  const back = amount !== null && amount <= max ? amount : 0;
  const after = p.amountTotal - p.amountRefunded - back;

  async function send() {
    if (!ready || amount === null) return;
    setHolding(false);
    setBusy(true);
    setError(null);
    try {
      const updated = await api.refund(p.id, mode === "full" ? undefined : amount, reason, key);
      onRefunded(updated, amount);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "The refund was not sent. Try again.");
      setBusy(false);
    }
  }
  const startHold = () => {
    if (!ready || holding) return;
    setHolding(true);
    holdTimer.current = window.setTimeout(send, reduce ? 300 : HOLD_MS);
  };
  const stopHold = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  };
  const onKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") stopHold();
  };
  const submit = (e: FormEvent) => e.preventDefault();

  const pct = (n: number) => `${(Math.max(0, n) / p.amountTotal) * 100}%`;
  const label = busy
    ? "Sending refund"
    : holding
      ? "Keep holding…"
      : problem
        ? "Check the amount"
        : amount
          ? `Hold to refund ${formatMoney(amount, p.currency)}`
          : "Type an amount";

  return (
    <form className="py-refund" onSubmit={submit} aria-labelledby="refund-title">
      <div className="py-refund-head">
        <h3 id="refund-title">Refund</h3>
        <div className="ov-seg" role="radiogroup" aria-label="How much to refund">
          {(["full", "part"] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} disabled={busy}>
              {mode === m && <motion.span layoutId="py-refund-pill" className="ov-seg-pill" transition={spring} />}
              <span>{m === "full" ? "Everything left" : "Part of it"}</span>
            </button>
          ))}
        </div>
      </div>

      {mode === "part" && (
        <div className="py-refund-amount">
          <label className={`py-money-field ${problem ? "invalid" : ""}`}>
            <span className="sr-only">Amount to refund</span>
            <span aria-hidden="true">$</span>
            <input
              inputMode="decimal"
              autoFocus
              placeholder="0.00"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-invalid={!!problem}
              aria-describedby="refund-effect"
              disabled={busy}
            />
          </label>
          <div className="py-quick" aria-label="Quick amounts">
            {[25, 50, 75].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setText((Math.floor((max * n) / 100) / 100).toFixed(2))}
                disabled={busy}
              >
                {n}%
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="py-reasons" role="radiogroup" aria-label="Reason">
        {REASONS.map((r) => (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={reason === r.value}
            onClick={() => setReason(r.value)}
            disabled={busy}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="py-split-bar" aria-hidden="true">
        {p.amountRefunded > 0 && <i className="was" style={{ width: pct(p.amountRefunded) }} />}
        <i className="back" style={{ width: pct(back) }} />
        <i className="keep" style={{ width: pct(after) }} />
      </div>
      <p id="refund-effect" className={`py-refund-effect ${problem ? "bad" : ""}`} aria-live="polite">
        {problem ??
          (amount ? (
            <>
              <span>
                <b className="num">{formatMoney(amount, p.currency)}</b> goes back{method ? ` to ${method}` : ""}
              </span>
              <span>
                You keep <b className="num">{formatMoney(after, p.currency)}</b>
              </span>
            </>
          ) : (
            "Type the amount to see what the customer gets back."
          ))}
      </p>

      {isSample && <p className="py-refund-hint">This is sample data. Refunds work on payments you make in test mode.</p>}
      {error && (
        <p className="py-refund-effect bad" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        className={`cv-hold py-hold ${holding ? "is-holding" : ""}`}
        disabled={!ready && !busy}
        aria-disabled={busy || undefined}
        onPointerDown={(e) => {
          if (busy) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          startHold();
        }}
        onPointerUp={stopHold}
        onPointerCancel={stopHold}
        onKeyDown={onKey}
        onKeyUp={onKeyUp}
        onContextMenu={(e) => e.preventDefault()}
        style={{ ["--hold-ms" as string]: `${reduce ? 300 : HOLD_MS}ms` }}
        aria-describedby="refund-hold-help"
      >
        <span className="cv-hold-fill" aria-hidden="true" />
        <span className="cv-hold-text">
          <strong>
            {busy && <Spinner size={16} label="Sending refund" />} {label}
          </strong>
          {!busy && ready && <small>Can't be undone. 5 to 10 working days to arrive</small>}
        </span>
      </button>
      <p id="refund-hold-help" className="sr-only">
        Press and hold the button, or hold Space, until it fills. Refunds can't be undone.
      </p>
    </form>
  );
}
