import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  CheckIcon,
  PlusIcon,
  ReceiptIcon,
  ShieldIcon,
  TruckIcon,
} from "../components/Icons";
import { ProductArt } from "../components/ProductArt";
import { useCart } from "../lib/CartContext";
import { MAX_PER_PRODUCT } from "../lib/cart";
import { formatMoney } from "../lib/money";
import type { Product } from "../lib/types";
import { useProducts } from "../lib/useProducts";

export function ShopPage() {
  const { products, error } = useProducts();
  const [toast, setToast] = useState<string | null>(null);
  const { setDrawerOpen } = useCart();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <>
      <section className="hero">
        <div className="container hero-center">
          <p className="hero-pill">
            <span className="hero-chip">
              <span className="dot" aria-hidden="true" /> Test mode
            </span>
            <span className="hero-pill-text">
              Payments run on Stripe, no real money moves
            </span>
          </p>
          <h1>Good things for a calmer desk.</h1>
          <p className="hero-lede">
            Simple, well-made pieces with honest prices. Pay by card, UPI or
            wallet in under a minute.
          </p>
          <div className="hero-ctas">
            <a href="#collection" className="btn btn-primary btn-lg">
              Shop the collection
            </a>
            <Link to="/dashboard" className="btn btn-secondary btn-lg">
              See the merchant dashboard
            </Link>
          </div>
        </div>

        <div className="container">
          <div className="frame" id="collection">
            <div className="frame-head">
              <h2>The collection</h2>
              <p>
                {products
                  ? `${products.length} pieces, free shipping, tax shown before you pay`
                  : " "}
              </p>
            </div>
            {error && <p className="banner banner-danger">{error}</p>}
            <div className="product-grid">
              {products
                ? products.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      onAdded={() => setToast(`${p.name} added to your bag`)}
                    />
                  ))
                : !error &&
                  Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className="product-card is-loading" />
                  ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container promises">
        <Promise
          icon={<TruckIcon />}
          title="Free shipping"
          text="On every order, with no minimum."
        />
        <Promise
          icon={<ReceiptIcon />}
          title="No extra fees"
          text="Tax is shown in your bag, before checkout."
        />
        <Promise
          icon={<ShieldIcon />}
          title="Secure payments"
          text="Card details go straight to the payment provider."
        />
      </section>

      {toast && (
        <div className="toast" role="status">
          <span className="toast-check">
            <CheckIcon width={14} height={14} />
          </span>
          {toast}
          <button className="toast-action" onClick={() => setDrawerOpen(true)}>
            View bag
          </button>
        </div>
      )}
    </>
  );
}

function Promise({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="promise">
      <span className="promise-icon">{icon}</span>
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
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
  return (
    <article className="product-card">
      <div className="product-media">
        <ProductArt productId={product.id} accent={product.accent} />
        {inBag > 0 && <span className="in-bag">{inBag} in bag</span>}
      </div>
      <div className="product-info">
        <div>
          <h3>{product.name}</h3>
          <p>{product.tagline}</p>
        </div>
        <div className="product-buy">
          <span className="price">
            {formatMoney(product.unitAmount, product.currency)}
          </span>
          <button
            className="add-btn"
            aria-label={`Add ${product.name} to bag`}
            disabled={inBag >= MAX_PER_PRODUCT}
            onClick={() => {
              dispatch({ type: "add", productId: product.id });
              onAdded();
            }}
          >
            <PlusIcon width={18} height={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
