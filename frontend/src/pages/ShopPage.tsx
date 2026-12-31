import { prefersLessMotion } from '../lib/motion'
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { isSection, scrollToSection } from "../lib/sections";
import { CheckIcon, PlusIcon } from "../components/Icons";
import { ProductArt } from "../components/ProductArt";
import { HeroStage } from "../components/hero/HeroStage";
import { useCart } from "../lib/CartContext";
import { MAX_PER_PRODUCT } from "../lib/cart";
import { formatMoney } from "../lib/money";
import type { Product } from "../lib/types";
import { useProducts } from "../lib/useProducts";

const STEPS = [
  {
    title: "Your card goes to Stripe",
    text: "Card details go from the payment form straight to Stripe. They never touch Lumora's server.",
  },
  {
    title: "Stripe checks with your bank",
    text: "Card, UPI or wallet. Stripe asks the bank and gets a yes or a no.",
  },
  {
    title: "A signed message confirms it",
    text: "Stripe tells the server the payment went through. The server checks the message is really from Stripe before it marks the order paid.",
  },
  {
    title: "Your receipt is ready",
    text: "The page waits for that confirmation, then shows what you paid and how.",
  },
];

export function ShopPage() {
  const { products, error } = useProducts();
  const [toast, setToast] = useState<string | null>(null);
  const { setDrawerOpen } = useCart();

  // Opened from another page's Shop or How it works link: go to that section once it's drawn.
  const location = useLocation();
  const section = (location.state as { section?: string } | null)?.section ?? "";
  useEffect(() => {
    if (!isSection(section)) return;
    const raf = requestAnimationFrame(() => scrollToSection(section));
    return () => cancelAnimationFrame(raf);
  }, [location.key, section]);

  const [toastOut, setToastOut] = useState(false);
  useEffect(() => {
    if (!toast) return;
    setToastOut(false);
    // It fades and drops away before it goes, instead of vanishing.
    const out = setTimeout(() => setToastOut(true), 2600);
    const t = setTimeout(() => setToast(null), 2860);
    return () => {
      clearTimeout(out);
      clearTimeout(t);
    };
  }, [toast]);

  return (
    <>
      <HeroStage />

      <section className="r5-shop" id="collection">
        <div className="container">
          <div className="r5-head">
            <h2 className="r5-h2">The collection</h2>
            <p>
              {products
                ? `${products.length} pieces with free shipping. Tax shows in your bag before you pay.`
                : " "}
            </p>
          </div>
          {error && <p className="banner banner-danger">{error}</p>}
          <div className="r5-grid">
            {products
              ? products.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    onAdded={() => setToast(`${p.name} added`)}
                  />
                ))
              : !error &&
                Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="r5-p is-loading" />
                ))}
          </div>
        </div>
      </section>

      <FlowBand />

      {toast && (
        <div className={`toast r5-toast ${toastOut ? "is-leaving" : ""}`} role="status">
          <span className="toast-check">
            <CheckIcon width={14} height={14} />
          </span>
          <span className="r5-toast-text">{toast}</span>
          <button className="toast-action" onClick={() => setDrawerOpen(true)}>
            View bag
          </button>
        </div>
      )}
    </>
  );
}

function FlowBand() {
  const railRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const reduce = prefersLessMotion();
    const steps = Array.from(rail.querySelectorAll<HTMLElement>(".r5-step"));
    // Each step's dot turns solid once the filling line reaches its centre.
    const light = (p: number) => {
      const vertical = window.matchMedia?.("(max-width: 820px)").matches ?? false;
      for (const li of steps) {
        const lit = vertical
          ? 9 + (rail.clientHeight - 18) * p >= li.offsetTop + 9
          : p * rail.clientWidth >= li.offsetLeft + 9;
        li.classList.toggle("is-lit", lit);
      }
    };
    if (reduce) {
      rail.style.setProperty("--p", "1");
      light(1);
      return;
    }
    const update = () => {
      const r = rail.getBoundingClientRect();
      const v = window.innerHeight;
      const p = Math.min(1, Math.max(0, (v * 0.85 - r.top) / (r.height + v * 0.3)));
      rail.style.setProperty("--p", p.toFixed(3));
      light(p);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <section className="r5-flow" id="how">
      <div className="container">
        <div className="r5-head">
          <h2 className="r5-h2">What happens when you tap Pay</h2>
          <p>
            Lumora marks an order paid only when Stripe confirms it, never
            because the browser says so.
          </p>
        </div>
        <ol className="r5-rail" ref={railRef}>
          {STEPS.map((s, i) => (
            <li key={s.title} className="r5-step">
              <span className="r5-n" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ProductCard({
  product,
  onAdded,
}: {
  product: Product;
  onAdded: () => void;
}) {
  const { lines, dispatch } = useCart();
  const inBag = lines.find((l) => l.productId === product.id)?.quantity ?? 0;
  const full = inBag >= MAX_PER_PRODUCT;
  return (
    <article className="r5-p">
      <div className="r5-art">
        <ProductArt productId={product.id} accent={product.accent} />
        {inBag > 0 && <span className="in-bag">{inBag} in bag</span>}
      </div>
      <div className="r5-info">
        <div className="r5-name">
          <h3>{product.name}</h3>
          <p>{full ? `Limit of ${MAX_PER_PRODUCT} per order` : product.tagline}</p>
        </div>
        <span className="r5-price">
          {formatMoney(product.unitAmount, product.currency)}
        </span>
        <button
          className="r5-add"
          aria-label={`Add ${product.name} to bag`}
          disabled={full}
          onClick={() => {
            dispatch({ type: "add", productId: product.id });
            onAdded();
          }}
        >
          <PlusIcon width={18} height={18} />
        </button>
      </div>
    </article>
  );
}
