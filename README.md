# Stripe Payments Demo · Spring Boot + React

A complete online-payment flow for a small store: a storefront, a gateway-style checkout built on the **Stripe Payment Element**, webhook-confirmed orders, and a merchant dashboard with refunds. Everything runs in **Stripe test mode**.

"Lumora" is a made-up store used for the demo.

## What it shows

| Area | What's implemented |
| --- | --- |
| Checkout | Two-column checkout: order summary with a clear price breakdown (subtotal, shipping, payment fee, tax, total) beside the payment form. Prices and tax are calculated on the server from product ids, never trusted from the browser |
| Payments | PaymentIntents with automatic payment methods. Card details go from Stripe's Payment Element straight to Stripe and never reach this server |
| Webhooks | `Stripe-Signature` verification on the raw body, rejection of old timestamps, and duplicate-event protection. Orders are marked paid only by `payment_intent.succeeded`, never by the browser |
| Refunds | Full and partial refunds with idempotency keys, so a retried request never refunds twice. `charge.refunded` keeps totals in sync |
| Dashboard | Opens on the payments list with the selected payment beside it; a summary sentence that always adds up to the rows shown; period, search and outcome filters; refunds (full or partial) right in the payment record, showing what goes back and what you keep before you confirm; a Trends page with daily volume (with a table view) and how payments ended. Layout adapts to the space it has, from phones to wide screens |
| UI | Responsive React + TypeScript, light and dark mode, keyboard-friendly dialogs, reduced-motion support |
| Safety | Secrets only from environment variables, a guard that refuses live keys, RFC 9457 error responses, CORS limited to the web app |
| Quality | 16 backend tests (MockMvc and signed webhook payloads), 15 frontend tests (Vitest and Testing Library), CI on every push |

## Architecture

```mermaid
flowchart LR
    U[Customer browser] --> W[Web app<br/>React + TypeScript]
    W -->|items| A[Payments API<br/>Spring Boot 3 · Java 21]
    A -->|create PaymentIntent<br/>refunds| S[(Stripe API)]
    W -->|card details via<br/>Payment Element| S
    S -->|signed webhook events| A
    A --> D[(H2 / any JPA database)]
```

### Payment flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Spring Boot API
    participant S as Stripe
    B->>API: POST /api/checkout/payment-intents {items}
    API->>API: price items and tax from the catalog, save PENDING order
    API->>S: create PaymentIntent (idempotency key)
    S-->>API: client secret
    API-->>B: client secret + order summary
    B->>S: confirmPayment (Payment Element)
    S->>API: webhook payment_intent.succeeded (signed)
    API->>API: verify signature, skip duplicates, mark SUCCEEDED
    B->>API: GET /api/checkout/payment-intents/{id} (polls until paid)
    API-->>B: receipt
```

## Project layout

```
backend/                     Spring Boot API
  src/main/java/demo/payments/
    catalog/                 products and prices (server side)
    checkout/                PaymentIntent creation
    payment/                 orders, refunds, dashboard endpoints
    stripe/                  StripeGateway interface + Stripe SDK implementation
    webhook/                 signature check and event handling
    demo/                    optional sample data ("demo" profile)
frontend/                    React + TypeScript (Vite)
  src/pages/                 shop, checkout, receipt, dashboard
  src/components/            layout pieces, charts, dialogs, product art
  src/preview/               sample-data API for the static preview build
docker-compose.yml           API + web app + Stripe CLI webhook forwarding
```

## Run it locally

### 1. Get Stripe test keys

1. Create a free Stripe account and stay in **test mode**.
2. From **Developers → API keys**, copy the secret key (`sk_test_...`) and the publishable key (`pk_test_...`).
3. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run `stripe login`.

The API refuses to start with a live key.

### 2. Start the API

```bash
cd backend
export STRIPE_SECRET_KEY=sk_test_...
export STRIPE_WEBHOOK_SECRET=whsec_...   # printed by the next step
mvn spring-boot:run -Dspring-boot.run.profiles=demo   # "demo" adds two weeks of sample payments
```

### 3. Forward webhooks

```bash
stripe listen --forward-to localhost:8080/api/webhooks/stripe
```

The CLI prints a `whsec_...` signing secret. Use it as `STRIPE_WEBHOOK_SECRET`.

### 4. Start the web app

```bash
cd frontend
cp .env.example .env.local      # add your pk_test_ key
npm install
npm run dev
```

Open http://localhost:5173, add a few items and pay with a test card.

### Or with Docker

```bash
cp .env.example .env                                  # add your test keys
docker compose run --rm stripe listen --print-secret  # copy into STRIPE_WEBHOOK_SECRET
docker compose up --build
```

Then open http://localhost:3000.

## Test cards

| Card number | Result |
| --- | --- |
| `[REDACTED-PAN]` | Payment succeeds |
| `[REDACTED-PAN]` | Asks for 3D Secure authentication |
| `[REDACTED-PAN]` | Declined (insufficient funds) |

Use any future expiry date, any CVC and any postcode.

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/products` | Catalog |
| `POST` | `/api/checkout/payment-intents` | Price the bag and create a PaymentIntent `{items:[{productId,quantity}], customerEmail?}` |
| `GET` | `/api/checkout/payment-intents/{id}` | Order status for the receipt page |
| `POST` | `/api/webhooks/stripe` | Stripe webhook endpoint |
| `GET` | `/api/payments?status=` | Payments, newest first |
| `GET` | `/api/payments/summary` | Volumes, counts and success rate |
| `GET` | `/api/payments/timeseries?days=14` | Successful volume per day |
| `POST` | `/api/payments/{id}/refunds` | Refund `{amount?, reason?}`. Send an `Idempotency-Key` header |
| `GET` | `/api/payments/{id}/refunds` | Refunds for a payment |

Errors use RFC 9457 problem documents with a stable `code`, for example `amount_too_high` or `not_refundable`.

Webhook events handled: `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`, `charge.refunded`.

## Tests

```bash
cd backend && mvn test        # checkout pricing, webhook signatures, duplicates, refunds
cd frontend && npm test       # money and card helpers, cart logic, payments page
```

Webhook tests sign payloads with HMAC-SHA256 exactly as Stripe does, so signature verification is tested for real.

## Static preview

`npm run build:preview` builds the web app against an in-memory sample API instead of the backend, so the interface can be shown without keys. The preview uses a sample card form for demonstration only; the real app uses Stripe's Payment Element.

`npm run build:preview` keeps the route in memory and uses relative asset paths, so the build also works inside a frame or from a subfolder.

The hosted demo runs as a Cloudflare Worker with static assets (name `lumora-demo`, deployed from `main`). Its build runs from the repository root: it installs and builds in `frontend` with `npm run build:site`, then writes a `wrangler.json` whose assets directory is `frontend/dist-preview` and whose `not_found_handling` is `single-page-application`, so any address that isn't a file, like `/dashboard/payments`, gets `index.html`. On a Cloudflare build (`WORKERS_CI=1`, or `CF_PAGES=1` on Pages) the build also adds a `_headers` file, from `frontend/cloudflare/_headers`, with the security headers and a year's caching for `/assets`. No environment variables or keys are needed.

The demo can also run on Netlify: `netlify.toml` is set up for it: import the repository in Netlify and it builds `frontend` with `npm run build:site` (the same sample API, but real addresses like `/dashboard/payments`) and serves `frontend/dist-preview`, with every path falling back to `index.html` so a refresh or a shared link opens the same page. No environment variables or keys are needed.

Link previews (LinkedIn, WhatsApp, Slack, X) come from Open Graph and X tags that the build writes into `index.html`, because those crawlers don't run the app. The picture is `frontend/public/og.jpg` (1200 x 627), and `frontend/public/robots.txt` lets every crawler in. The tags need the site's full address, which is set once, as `SITE_URL` in `frontend/.env.preview`: if the address changes, change it there. A build with no `SITE_URL`, like a local or Docker build, leaves out the picture and address tags.

## Going further

- Swap H2 for PostgreSQL by setting `DATABASE_URL` and adding the driver.
- Use Stripe Tax instead of the fixed demo tax rate.
- Add Stripe Billing for subscriptions, or Connect for marketplace payouts.
- Deploy the API to AWS (ECS or Elastic Beanstalk) with secrets in AWS Secrets Manager.
