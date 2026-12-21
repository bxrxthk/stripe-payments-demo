# Stripe Payments Demo · Spring Boot + React

A complete card-payment flow built on **Stripe Checkout**: a small storefront, a hosted checkout, webhook-confirmed orders, and a payments dashboard with full and partial refunds. Everything runs in **Stripe test mode**.

"Lumora" is a made-up store used for the demo.

## What it shows

| Area | What's implemented |
| --- | --- |
| Checkout | Stripe Checkout Sessions created on the server, with prices taken from a server-side catalog (the browser only sends product ids and quantities) |
| Webhooks | `Stripe-Signature` verification on the raw request body, rejection of old timestamps, and duplicate-event protection |
| Order status | Orders are marked paid only by the `checkout.session.completed` webhook, never by the redirect alone. The success page waits for that confirmation |
| Refunds | Full and partial refunds through the Refunds API, with idempotency keys so a retried request never refunds twice. `charge.refunded` keeps the totals in sync |
| Dashboard | Gross and net volume, success rate, a status filter, card brand and last 4, and a refund dialog |
| Safety | Secrets only from environment variables, a guard that refuses live keys, RFC 9457 error responses, and CORS limited to the web app |
| Quality | 15 backend tests (MockMvc + signed webhook payloads), 9 frontend tests (Vitest + Testing Library), CI on every push |

## Architecture

```mermaid
flowchart LR
    U[Customer browser] -->|React app| W[Web app<br/>Vite + React + TS]
    W -->|/api/products<br/>/api/checkout/sessions| A[Payments API<br/>Spring Boot 3 · Java 21]
    A -->|Checkout Sessions<br/>Refunds| S[(Stripe API)]
    U -->|card details| C[Stripe Checkout<br/>hosted page]
    C --> S
    S -->|signed webhook events| A
    A --> D[(H2 / any JPA database)]
    W -->|/api/payments<br/>/api/payments/:id/refunds| A
```

### Payment flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Spring Boot API
    participant S as Stripe
    B->>API: POST /api/checkout/sessions {items}
    API->>API: price items from catalog, save PENDING order
    API->>S: create Checkout Session (idempotency key)
    S-->>API: session id + url
    API-->>B: url
    B->>S: customer pays on hosted Checkout
    S-->>B: redirect to /checkout/success?session_id=...
    S->>API: webhook checkout.session.completed (signed)
    API->>API: verify signature, skip duplicates, mark SUCCEEDED
    B->>API: GET /api/checkout/sessions/{id} (polls until paid)
    API-->>B: order with status SUCCEEDED
```

Card numbers never reach this app: the customer types them on Stripe's hosted page, which keeps the app out of most PCI DSS scope.

## Project layout

```
backend/                     Spring Boot API
  src/main/java/demo/payments/
    catalog/                 products and prices (server side)
    checkout/                Checkout Session creation
    payment/                 orders, refunds, dashboard endpoints
    stripe/                  StripeGateway interface + Stripe SDK implementation
    webhook/                 signature check and event handling
    demo/                    optional sample data ("demo" profile)
frontend/                    React + TypeScript (Vite)
  src/pages/                 store, success, cancel, dashboard
  src/components/            layout, refund dialog, badges, product art
  src/preview/               sample-data API for the static preview build
docker-compose.yml           API + web app + Stripe CLI webhook forwarding
```

## Run it locally

### 1. Get Stripe test keys

1. Create a free Stripe account and stay in **test mode**.
2. Copy the secret key from **Developers → API keys** (it starts with `sk_test_`).
3. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run `stripe login`.

The API refuses to start with a live key.

### 2. Start the API

```bash
cd backend
export STRIPE_SECRET_KEY=sk_test_...
export STRIPE_WEBHOOK_SECRET=whsec_...   # printed by the next step
mvn spring-boot:run
```

Add `-Dspring-boot.run.profiles=demo` to fill the dashboard with sample payments.

### 3. Forward webhooks

```bash
stripe listen --forward-to localhost:8080/api/webhooks/stripe
```

The CLI prints a `whsec_...` signing secret. Use it as `STRIPE_WEBHOOK_SECRET`.

### 4. Start the web app

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173, add a few items and pay with a test card.

### Or with Docker

```bash
cp .env.example .env                                # add your sk_test_ key
docker compose run --rm stripe listen --print-secret  # copy into STRIPE_WEBHOOK_SECRET
docker compose up --build
```

Then open http://localhost:3000.

## Test cards

| Card number | Result |
| --- | --- |
| `4242 4242 4242 4242` | Payment succeeds |
| `4000 0000 0000 9995` | Declined (insufficient funds) |
| `4000 0025 0000 3155` | Asks for 3D Secure authentication |

Use any future expiry date, any CVC and any postcode.

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/products` | Catalog |
| `POST` | `/api/checkout/sessions` | Create a Checkout Session `{items:[{productId,quantity}], customerEmail?}` |
| `GET` | `/api/checkout/sessions/{sessionId}` | Order status for the success page |
| `POST` | `/api/webhooks/stripe` | Stripe webhook endpoint |
| `GET` | `/api/payments?status=` | Payments, newest first |
| `GET` | `/api/payments/summary` | Volumes, counts and success rate |
| `POST` | `/api/payments/{id}/refunds` | Refund `{amount?, reason?}`. Send an `Idempotency-Key` header |
| `GET` | `/api/payments/{id}/refunds` | Refunds for a payment |

Errors use RFC 9457 problem documents with a stable `code`, for example `amount_too_high` or `not_refundable`.

Webhook events handled: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `payment_intent.payment_failed`, `charge.refunded`.

## Tests

```bash
cd backend && mvn test        # checkout, webhook signatures, duplicates, refunds
cd frontend && npm test       # money formatting, cart logic, dashboard
```

Webhook tests sign payloads with HMAC-SHA256 exactly as Stripe does, so signature verification is tested for real.

## Static preview

`npm run build:preview` builds the web app with an in-memory sample API instead of the backend, so the UI can be shown anywhere without keys. It's for showing the interface only. The real flow needs the API and Stripe.

## Going further

- Swap H2 for PostgreSQL by setting `DATABASE_URL` and adding the driver.
- Add Stripe Billing for subscriptions, or Connect for marketplace payouts.
- Deploy the API to AWS (ECS or Elastic Beanstalk) with secrets in AWS Secrets Manager.
