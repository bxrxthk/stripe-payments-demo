---
version: round-5
name: Lumora
description: Lumora is a made-up desk goods store that demos a Stripe payment flow. Round 5 splits the brand in two moods. Marketing is a lamp-lit night with one loud filament orange and a giant wordmark, with real payment UI floating in 3D. Money screens (checkout, receipt, dashboard) are quiet: plain ink on light grey, one button. One font, Geist, everywhere.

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
  fontFamily: "Geist"       # the only font; variable, weights 400 500 600 700 only, no width axis
  fallback: "Geist Fallback" # Arial sized to Geist's letters and line height, so nothing jumps on load
  scale:                     # CSS tokens --t-*; every font rule uses one
    small:    "12px"                          # captions, meta, tooltip
    label:    "13px"                          # labels, chips, buttons, table text
    body:     "15px"                          # paragraphs, list rows
    input:    "16px"                          # typed text in fields (phones zoom under 16px)
    section:  "20px"                          # section and panel titles, logo name
    page:     "clamp(26px, 2.6vw, 32px)"      # page titles, hero lede
    display:  "clamp(44px, 6.6vw, 96px)"      # marketing headlines
    wordmark: "min(21.5vw, 46vh)"             # the giant LUMORA, fitted to the hero width by JS
    money-s:  "clamp(20px, 2vw, 24px)"        # prices, totals in lists, card number
    money-m:  "clamp(30px, 3.2vw, 40px)"      # KPI figures, Convert amounts, checkout total
    money-l:  "clamp(44px, 4.6vw, 64px)"      # receipt and record amounts
    money-xl: "clamp(52px, 6.4vw, 92px)"      # Overview and Payments hero amounts
  tracking: { display: "-0.035em", tight: "-0.02em" }  # large type only
  figures: tabular                            # set on body, so every number lines up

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
- One font, Geist, for everything. Hierarchy comes only from size and weight, so the page reads calm and consistent.
- Real product UI is the hero picture. No stock photos, no abstract blobs.
- The calm track uses the same Geist at quieter sizes, light grey, plain ink. Ember never appears on a money screen.

## Colors

- **Ember** is for the wordmark, the main CTA on dark, the add-to-bag hover, the flow band and the bag count. One filled ember button per band.
- **Night** is the marketing ground. Card faces are a two-stop gradient from #33261c to #211810 with a 1px hairline at 14% cream.
- **Calm** pages (checkout, receipt, dashboard) keep the round 4 tokens in `styles.css`: grey ground, white panels, charcoal primary button. Ember only appears there in the logo mark.
- Status: `ok` green for paid, grey for refunded, `bad` red for failed. Always paired with a word, never colour alone.

## Typography

- One font, Geist (SIL Open Font License, files in `frontend/src/assets/fonts`, preloaded from `index.html`). The rupee, euro and dollar signs all come from Geist itself: ₹ is in the latin-ext file.
- Every font rule uses a step of the scale (`--t-*` in `styles.css`). A size fitted to its box, like the Convert amounts or the Overview hero, is capped by a step. The only exception is the $ on the coin picture, which is lettering inside the SVG.
- Four weights: 400 regular for text, 500 for labels and buttons, 600 for titles, 700 for money, display and the wordmark. No 800 or 900, and no width axis.
- Large type gets slightly tight tracking (`--tr-display` -0.035em, `--tr-tight` -0.02em). The card number keeps open tracking so its groups read.
- Display headings are uppercase only at display size. Never uppercase labels.
- Money and numbers use tabular figures everywhere (set once on `body`), marketing cards included, so the rolling reels never shift.
- Buttons and fields inherit the font. Typed text is never under 16px on phones, so iOS doesn't zoom.
- Body lines stay under 70 characters.
- `type.guard.test.ts` fails if another family, a width axis, a weight outside 400 to 700 or a size off the scale comes back.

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

- **Hero card**: `night-face` gradient, 18px radius, 13px text, one strong figure in Geist 700.
- **Test card**: ember radial gradient, chip, 4242 number in Geist with tabular figures and open tracking, 1.586 ratio.
- **Product card**: the existing studio SVG art on its own palette, name, tagline, price in Geist 700, round ink add button that turns ember on hover.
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
