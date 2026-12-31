---
version: round-5
name: Lumora
description: Lumora is a made-up desk goods store that demos a Stripe payment flow. Round 5 splits the brand in two moods. Marketing is a lamp-lit night with one loud filament orange and a giant wordmark, with a card reader taking a contactless tap in 3D. Money screens (checkout, receipt, dashboard) are quiet: plain ink on light grey, one button. One font, Geist, everywhere.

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
    section:  "20px"                          # section and panel titles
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
  load: "once, in view: the test card taps the reader, the screen turns to a tick, the four payment pieces pop out around it"
  cursor: "computers only: pieces move up to 12px by depth with the mouse"
  scroll: "computers only: pieces ease apart as the hero scrolls out, on a scroll timeline"
---

## Overview

The hero is one payment, told in a few seconds: the 4242 test card taps a card reader on a dark desk, the reader's lights run, its screen turns from "Tap to pay" to a green tick, and four payment pieces appear around it: today's sales (with the new $96.12 added), the order confirmation, the receipt and a US dollar to rupee card. Every piece speaks the shopper's language, never API names. The scene is drawn in em, so one font-size scales it; every colour reads a palette variable; motion is transform and opacity only, plays once in view, and with less motion the finished picture shows at once. A full-width LUMORA wordmark in ember sits at the bottom, behind the scene.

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
- The logo is the L tile beside the outlined LUMORA, the same drawing as the big footer word (`Wordmark.tsx`): the outlines of Geist 700 capitals at -0.025em, unmerged, so the line also runs round the small fold in the L's corner and the notch at the R's leg. The line doesn't scale: 1.15px in the logo's text colour at 20px tall (14px on phones), 1.5px in ember at 55% for the footer word. Screen readers hear "Lumora". Both details stay at every size, by Barry's choice; at logo size the L's fold is about 2px and fills in a little, and it reads clearly as a fold from about 52px tall.
- The footer doesn't repeat the logo or the test mode line: the big outlined LUMORA is the sign-off. The hero has no test mode line either; checkout and the dashboard keep their Test mode labels. It's written for whoever is looking at the demo: Try a payment (the 4242 card with a copy button), Built with (Stripe, React, Spring Boot, the stack the repo really uses), the links, then "Made by Bharathkumar K" with one Get in touch button to his Fiverr page (`CONTACT_URL` in `ShopFooter.tsx`), opening in a new tab. No email, phone, newsletter or social icons.
- `type.guard.test.ts` fails if another family, a width axis, a weight outside 400 to 700 or a size off the scale comes back.

## Layout

- Content width 1240px, gutters `max(5vw, 16px)`.
- Hero: copy top-left, the reader scene on the right (47 by 34 em), wordmark full width at the bottom. Under 1180px the copy, the scene and the wordmark stack; on phones the scene keeps the reader, the order confirmation and the currency card.
- Collection: 3 / 2 / 1 columns. Flow: 4 steps on a horizontal rail, vertical on phones. Checkout: order summary beside the payment form.

## Elevation & depth

- Marketing cards: `0 30px 60px -20px rgba(0,0,0,.75)` plus a top inner highlight. Depth comes from `data-depth` (0.35 back to 1.4 front) driving parallax and spread.
- Calm panels: a 1px hairline and a soft 32px shadow. Nothing floats.
- No `backdrop-filter` and no animated filters, so phones stay smooth.

## Motion

- One orchestrated load moment, then motion only answers the person: the pieces' small mouse follow and scroll spread in the hero (computers only), the rail filling as you scroll the flow band.
- Idle drift on hero cards is 6 to 9 seconds, plus or minus 7px. Nothing else drifts.
- `prefers-reduced-motion`: everything shows in its final place, no drift, no follow, no spread, rail full.
- No motion on checkout, receipt or dashboard except the state the person just changed.

## Components

- **Hero pieces**: dark ones on a warm `night-face` gradient with a hairline, the receipt in light paper; 1.15em radius, one strong figure in Geist 600.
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
| ≥ 1180px | Hero copy beside the reader scene with all four pieces, mouse follow and scroll spread, nav links, 3-column collection |
| 760–1179px | Copy, scene and wordmark stack; the scene keeps all four pieces; no mouse follow |
| < 760px | The scene keeps the reader, the order confirmation and the currency card; theme switch hides, nav keeps Shop and Dashboard, bag stays, 1-column collection under 600px, vertical flow rail, toast spans the screen |

Touch targets are 44px or more. Inputs are 16px so phones don't zoom.

## How this file was made

The structure (frontmatter tokens, then overview, colours, type, layout, depth, components, do's and don'ts, responsive) follows the DESIGN.md format from the awesome-design-md collection. The content is Lumora's own, built from the round 5 direction: Autopilot's dark hero with floating UI, premotio's 3D motion and Monument's single loud colour and condensed type. No other site's tokens were copied. One idea borrowed from the Stripe entry: tabular figures on every money cell.
