import { useState, type FormEvent } from "react";
import { api, ApiError } from "../../lib/api";
import { brandName, formatLongDate } from "../../lib/format";
import { formatMoney, parseMoneyInput } from "../../lib/money";
import type { Payment, RefundReason } from "../../lib/types";
import { ArrowLeftIcon } from "../Icons";
import { Spinner } from "../Spinner";
import { Select } from "../Select";
import { StatusText } from "../StatusText";

const REASONS: { value: RefundReason; label: string }[] = [
  { value: "requested_by_customer", label: "Customer asked" },
  { value: "duplicate", label: "Charged twice" },
  { value: "fraudulent", label: "Fraud" },
];

/**
 * The selected payment, with the refund tool beside it.
 * The effect of a refund is shown before it is sent.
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
  const method = p.cardLast4
    ? `${brandName(p.cardBrand)} ending ${p.cardLast4}`
    : null;
  const kept = p.amountTotal - p.amountRefunded;

  return (
    <article className="record" aria-labelledby="record-title">
      <button className="record-back" onClick={onBack}>
        <ArrowLeftIcon width={16} height={16} /> All payments
      </button>

      <header className="record-head">
        <p className="record-who">
          {p.customerName ?? p.customerEmail ?? "Guest checkout"}
        </p>
        <h2 id="record-title" className="record-amount num">
          {formatMoney(p.amountTotal, p.currency)}
        </h2>
        <p className="record-line">
          <StatusText status={p.status} />
          <span>{formatLongDate(p.paidAt ?? p.createdAt)}</span>
        </p>
        {p.status === "FAILED" && p.failureMessage && (
          <p className="record-note bad">The bank said: {p.failureMessage}</p>
        )}
      </header>

      {p.refundableAmount > 0 ? (
        <RefundTool
          key={`${p.id}-${p.amountRefunded}`}
          payment={p}
          method={method}
          onRefunded={onRefunded}
        />
      ) : (
        p.amountRefunded > 0 && (
          <p className="record-note">
            {formatMoney(p.amountRefunded, p.currency)} went back to the
            customer. Nothing is left to refund.
          </p>
        )
      )}

      <section className="record-section">
        <h3>What they bought</h3>
        <ul className="record-items">
          {p.items.map((i) => (
            <li key={i.productId}>
              <span>
                {i.name}
                {i.quantity > 1 && (
                  <span className="muted"> × {i.quantity}</span>
                )}
              </span>
              <span className="num">
                {formatMoney(i.unitAmount * i.quantity, p.currency)}
              </span>
            </li>
          ))}
          <li className="sub">
            <span>Tax</span>
            <span className="num">{formatMoney(p.taxAmount, p.currency)}</span>
          </li>
          {p.amountRefunded > 0 && (
            <li className="sub">
              <span>Refunded</span>
              <span className="num">
                −{formatMoney(p.amountRefunded, p.currency)}
              </span>
            </li>
          )}
          <li className="total">
            <span>{p.amountRefunded > 0 ? "You kept" : "Total"}</span>
            <span className="num">
              {formatMoney(isFinal(p) ? kept : p.amountTotal, p.currency)}
            </span>
          </li>
        </ul>
      </section>

      <section className="record-section">
        <h3>Details</h3>
        <dl className="record-facts">
          <div>
            <dt>Email</dt>
            <dd>{p.customerEmail ?? "Not given"}</dd>
          </div>
          <div>
            <dt>Paid with</dt>
            <dd>{method ?? "Not recorded"}</dd>
          </div>
          <div>
            <dt>Started</dt>
            <dd>{formatLongDate(p.createdAt)}</dd>
          </div>
          <div>
            <dt>Payment ID</dt>
            <dd className="mono">{p.paymentIntentId ?? "—"}</dd>
          </div>
          <div>
            <dt>Order</dt>
            <dd className="mono">{p.id}</dd>
          </div>
        </dl>
      </section>
    </article>
  );
}

const isFinal = (p: Payment) =>
  p.status === "REFUNDED" || p.status === "PARTIALLY_REFUNDED";

function RefundTool({
  payment: p,
  method,
  onRefunded,
}: {
  payment: Payment;
  method: string | null;
  onRefunded: (p: Payment, amount: number) => void;
}) {
  const [mode, setMode] = useState<"full" | "part">("full");
  const [text, setText] = useState("");
  const [reason, setReason] = useState<RefundReason>("requested_by_customer");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // One key per attempt: a retried request after a timeout never refunds twice.
  const [key] = useState(() => crypto.randomUUID());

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
  const ready =
    !busy && !isSample && amount !== null && amount > 0 && amount <= max;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready || amount === null) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api.refund(
        p.id,
        mode === "full" ? undefined : amount,
        reason,
        key,
      );
      onRefunded(updated, amount);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "The refund was not sent. Try again.",
      );
      setBusy(false);
    }
  }

  const after =
    amount !== null && amount <= max
      ? p.amountTotal - p.amountRefunded - amount
      : null;

  return (
    <form className="refund" onSubmit={submit}>
      <div className="refund-head">
        <h3>Refund</h3>
        <div
          className="toggle"
          role="radiogroup"
          aria-label="How much to refund"
        >
          <button
            type="button"
            role="radio"
            aria-checked={mode === "full"}
            onClick={() => setMode("full")}
          >
            Everything left
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={mode === "part"}
            onClick={() => setMode("part")}
          >
            Part of it
          </button>
        </div>
      </div>

      {mode === "part" && (
        <label className="refund-field">
          <span>Amount</span>
          <span className={`money ${problem ? "invalid" : ""}`}>
            <span aria-hidden="true">$</span>
            <input
              inputMode="decimal"
              autoFocus
              placeholder="0.00"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-invalid={!!problem}
              aria-describedby="refund-effect"
            />
          </span>
        </label>
      )}

      <div className="refund-field">
        <Select
          label="Reason"
          value={reason}
          options={REASONS}
          onChange={setReason}
          disabled={busy}
        />
      </div>

      <p
        id="refund-effect"
        className={`refund-effect ${problem ? "bad" : ""}`}
        aria-live="polite"
      >
        {problem ??
          (amount
            ? `${formatMoney(amount, p.currency)} goes back${method ? ` to ${method}` : ""}. You keep ${formatMoney(after ?? 0, p.currency)}.`
            : "Type the amount to see what the customer gets back.")}
      </p>

      {isSample && (
        <p className="refund-hint">
          This is sample data. Refunds work on payments you make in test mode.
        </p>
      )}
      {error && (
        <p className="refund-effect bad" role="alert">
          {error}
        </p>
      )}

      <button className="refund-go" disabled={!ready}>
        {busy && <Spinner size={14} label="Sending refund" />}
        {busy
          ? "Sending refund"
          : `Refund ${amount ? formatMoney(amount, p.currency) : ""}`}
      </button>
      <p className="refund-hint">
        Refunds can't be undone. The customer sees the money in 5 to 10 working
        days.
      </p>
    </form>
  );
}
