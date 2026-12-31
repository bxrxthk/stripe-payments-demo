---
version: round-5
name: Lumora
description: Lumora is a made-up desk goods store that demos a Stripe payment flow. Round 5 splits the brand in two moods. Marketing is a lamp-lit night with one loud filament orange and a giant condensed wordmark, with real payment UI floating in 3D. Money screens (checkout, receipt, dashboard) are quiet: plain ink on light grey, Inter, one button.

colors:
  night: "#16100c"        # lamp-lit room, marketing ground
  night-face: "#2a1f17"   # floating card faces
  ember: "#ff5a1f"        # signature filament orange
  ember-hover: "#ff7a3d"
  glow: "#ffb070"         # lamp light, focus ring on dark
  on-night: "#fff4ea"
  paper: "#ffffff"        # collection band
  ink: "#16100c"
  ink-2: "#5c5249"
  calm: "#f3f2ef"         # checkout and dashboard ground
  calm-ink: "#17181c"
  calm-2: "#5b5e66"
  calm-line: "#e3e2de"
  ok: "#1f9d63"
  bad: "#c9372c"

typography:
  display:  { fontFamily: "Archivo", weight: 900, wdth: 62, case: upper, lineHeight: 0.8, tracking: -0.025em }
  wordmark: { fontFamily: "Archivo", weight: 900, wdth: 62, size: "31.5vw" }
  lede:     { fontFamily: "Archivo", weight: 500, wdth: 92, size: "24-34px", lineHeight: 1.12 }
  body:     { fontFamily: "Archivo", weight: 400, wdth: 100, size: "16-17px" }
  ui:       { fontFamily: "Inter", weight: "400-700", size: "14-16px" }   # checkout, receipt, dashboard only
  code:     { fontFamily: "ui-monospace", size: "12.5px" }                # event names like payment_intent.succeeded

rounded: { card: 18px, product: 22px, input: 10px, pay: 12px, pill: 9999px }
motion:
  ease: "cubic-bezier(.2,.9,.25,1)"
  load: "lamp flickers on, wordmark letters rise, cards fly in from depth with a 90ms stagger"
  cursor: "cards follow the mouse: translate by depth x 22px, rotate up to 12deg"
  scroll: "cards spread away from the lamp as the hero scrolls out"
---

## Overview

Lumora's name is light, so the hero is a dark desk lit by the Halo lamp. The lamp is the light source, and the payment UI floats in its light: a receipt, the 4242 test card, an order confirmation, a refund, a UPI approval, an exchange rate, today's takings. Every card speaks the shopper's language, never API names. A full-width LUMORA wordmark in ember sits at the bottom and bleeds off the edge. Cards sit both in front of and behind the wordmark, which gives the depth.

Below the hero the page walks down in loudness: the collection band, then a full ember band explaining how a payment is confirmed. Checkout, receipt and dashboard are their own calm pages (the round 4 look). The footer goes back to night with an outlined wordmark.

**Key characteristics**
- One signature colour, ember, used as a full field (wordmark, flow band), not as a polite accent.
- Condensed Archivo at weight 900 and width 62 for display. Archivo's width axis lets one family do display, lede and body.
- Real product UI is the hero picture. No stock photos, no abstract blobs.
- The calm track flips to Inter, light grey, plain ink. Ember never appears on a money screen.

## Colors

- **Ember** is for the wordmark, the main CTA on dark, the add-to-bag hover, the flow band and the bag count. One filled ember button per band.
- **Night** is the marketing ground. Card faces are a two-stop gradient from #33261c to #211810 with a 1px hairline at 14% cream.
- **Calm** pages (checkout, receipt, dashboard) keep the round 4 tokens in `styles.css`: grey ground, white panels, charcoal primary button. Ember only appears there in the logo mark.
- Status: `ok` green for paid, grey for refunded, `bad` red for failed. Always paired with a word, never colour alone.

## Typography

- Display headings are uppercase only at display size (52px and up). Never uppercase labels.
- Money and numbers use `font-variant-numeric: tabular-nums` everywhere, marketing cards included.
- Body lines stay under 70 characters.

## Layout

- Content width 1240px, gutters `max(5vw, 16px)`.
- Hero: copy top-left (Autopilot), lamp at 58% across, wordmark full-bleed at the bottom, cards placed by `--x`/`--y` percentages per breakpoint.
- Collection: 3 / 2 / 1 columns. Flow: 4 steps on a horizontal rail, vertical on phones. Checkout: order summary beside the payment form.

## Elevation & depth

- Marketing cards: `0 30px 60px -20px rgba(0,0,0,.75)` plus a top inner highlight. Depth comes from `data-depth` (0.35 back to 1.4 front) driving parallax and spread.
- Calm panels: a 1px hairline and a soft 32px shadow. Nothing floats.
- No `backdrop-filter` and no animated filters, so phones stay smooth.

## Motion

- One orchestrated load moment, then motion only answers the person: cursor follow and scroll spread in the hero, the rail filling as you scroll the flow band.
- Idle drift on hero cards is 6 to 9 seconds, plus or minus 7px. Nothing else drifts.
- `prefers-reduced-motion`: everything shows in its final place, no drift, no follow, no spread, rail full.
- No motion on checkout, receipt or dashboard except the state the person just changed.

## Components

- **Hero card**: `night-face` gradient, 18px radius, 13px text, one strong figure in Archivo 800 at width 75.
- **Test card**: ember radial gradient, chip, 4242 number in mono, 1.586 ratio.
- **Product card**: the existing studio SVG art on its own palette, name, tagline, price in Archivo 800, round ink add button that turns ember on hover.
- **Pay button**: full width, 52px, `calm-ink`, label carries the total ("Pay $115.56").

## Do's and don'ts

**Do**
- Keep loudness in marketing. Checkout and dashboard stay calm so payments feel trustworthy.
- Show the real payment pieces (receipt, webhook, refund) as the visuals.
- Keep every number consistent: the receipt, checkout and dashboard use the same catalog prices and 8% tax.

**Don't**
- Don't add a second loud colour.
- Don't colour one word inside a headline.
- Don't put ember, motion or display type on a money screen.
- Don't use real payment brand logos. "Visa ending 4242" as text is fine.

## Responsive behaviour

| Width | Changes |
|---|---|
| ≥ 900px | All seven hero cards, nav links, 3-column collection |
| 600–900px | Five hero cards, lamp moves right, 2-column collection |
| < 600px | Three hero cards (receipt, test card, order confirmed), lamp and theme switch hide, nav keeps Shop and Dashboard, bag stays, 1-column collection, vertical flow rail, toast spans the screen |

Touch targets are 44px or more. Inputs are 16px so phones don't zoom.

## How this file was made

The structure (frontmatter tokens, then overview, colours, type, layout, depth, components, do's and don'ts, responsive) follows the DESIGN.md format from the awesome-design-md collection. The content is Lumora's own, built from the round 5 direction: Autopilot's dark hero with floating UI, premotio's 3D motion and Monument's single loud colour and condensed type. No other site's tokens were copied. One idea borrowed from the Stripe entry: tabular figures on every money cell.
