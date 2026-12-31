import { prefersLessMotion } from '../../lib/motion'
import { SplitText } from '../motion/SplitText'
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ProductArt } from '../ProductArt'

/**
 * Round 5 hero: a lamp-lit desk at night. Payment UI floats in the lamp's light,
 * follows the cursor and spreads apart as the hero scrolls away.
 * Sample figures only; they match the catalog prices and the 8% demo tax.
 */
type Floating = { cls: string; depth: number; drift: number; delay: number; tint?: boolean; body: ReactNode }

const CARDS: Floating[] = [
  {
    cls: 'r5-c1',
    depth: 0.9,
    drift: 6.5,
    delay: 0,
    body: (
      <>
        <div>
          <span className="r5-okdot" />
          Payment received
        </div>
        <div className="r5-big">$96.12</div>
        <div className="r5-row">
          <span>Halo Desk Lamp</span>
          <span>$89.00</span>
        </div>
        <div className="r5-row">
          <span>Tax</span>
          <span>$7.12</span>
        </div>
        <div className="r5-row">
          <span>Visa ending 4242</span>
          <span>Just now</span>
        </div>
      </>
    ),
  },
  {
    cls: 'r5-c2',
    depth: 1.2,
    drift: 8,
    delay: -2,
    tint: true,
    body: (
      <>
        <div className="r5-meta">
          <span>Lumora</span>
          <span>Test card</span>
        </div>
        <span className="r5-sim" />
        <div className="r5-num" aria-label="4242 4242 4242 4242">
          <span>4242</span>
          <span>4242</span>
          <span>4242</span>
          <span>4242</span>
        </div>
        <div className="r5-meta">
          <span>Card holder</span>
          <span>12 / 34</span>
        </div>
      </>
    ),
  },
  {
    cls: 'r5-c3',
    depth: 0.35,
    drift: 7.2,
    delay: -1,
    body: (
      <>
        <span className="r5-k">USD to INR</span>
        <strong>₹8,213 at 85.45</strong>
        <span className="r5-k">Rate held for 10 min</span>
      </>
    ),
  },
  {
    cls: 'r5-c4 r5-chip',
    depth: 1,
    drift: 6,
    delay: -3,
    body: (
      <>
        <span className="r5-tick">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
        </span>
        <span>
          <strong>Order confirmed</strong>
          <span className="r5-k">Receipt sent by email</span>
        </span>
      </>
    ),
  },
  {
    cls: 'r5-c5',
    depth: 0.5,
    drift: 9,
    delay: 0,
    body: (
      <>
        <span className="r5-k">Partial refund</span>
        <strong>$18.00 sent back</strong>
        <span className="r5-k">To Mastercard 4444</span>
      </>
    ),
  },
  {
    cls: 'r5-c6 r5-chip',
    depth: 0.6,
    drift: 7.6,
    delay: -4,
    body: (
      <>
        <span className="r5-upi">UPI</span>
        <span>
          <strong>Approved</strong>
          <span className="r5-k">in 6 seconds</span>
        </span>
      </>
    ),
  },
  {
    cls: 'r5-c7',
    depth: 1.4,
    drift: 8.4,
    delay: -1.5,
    body: (
      <>
        <span className="r5-k">Today</span>
        <strong>$1,284.50</strong>
        <div className="r5-bars">
          {[38, 55, 30, 70, 48, 82, 100].map((h, i) => (
            <i key={i} style={{ height: `${h}%` }} />
          ))}
        </div>
      </>
    ),
  },
]

export function HeroStage() {
  const heroRef = useRef<HTMLElement>(null)
  const wordRef = useRef<HTMLHeadingElement>(null)
  const lampRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const hero = heroRef.current
    const word = wordRef.current
    const lamp = lampRef.current
    if (!hero || !word || !lamp) return
    const cards = Array.from(hero.querySelectorAll<HTMLElement>('.r5-c'))
    const reduce = prefersLessMotion()

    // Size the wordmark so it spans the hero, capped at half its height.
    const fit = () => {
      word.style.fontSize = ''
      const base = parseFloat(getComputedStyle(word).fontSize)
      if (!word.offsetWidth) return
      const size = Math.min((base * hero.clientWidth * 0.96) / word.offsetWidth, hero.clientHeight * 0.5)
      word.style.fontSize = `${size.toFixed(1)}px`
    }

    // Each card spreads away from the lamp as you scroll. The spread runs in CSS on a scroll
    // timeline (off the main thread), so here we only measure where each card should go.
    // Offsets ignore transforms, so this is stable.
    const measure = () => {
      const cx = hero.clientWidth * 0.6
      const cy = hero.clientHeight * 0.42
      cards.forEach((c) => {
        const d = Number(c.dataset.depth)
        const dx = c.offsetLeft + c.offsetWidth / 2 - cx
        const dy = c.offsetTop + c.offsetHeight / 2 - cy
        const len = Math.hypot(dx, dy) || 1
        const push = 160 + 260 * d
        c.style.setProperty('--sx', `${((dx / len) * push).toFixed(0)}px`)
        c.style.setProperty('--sy', `${((dy / len) * push).toFixed(0)}px`)
      })
    }

    // The mouse tilt, on computers only. Touch screens get no per-frame work at all, so the
    // cards simply scroll with the page.
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false
    let mx = 0
    let my = 0
    let tx = 0
    let ty = 0
    let raf = 0
    const frame = () => {
      mx += (tx - mx) * 0.07
      my += (ty - my) * 0.07
      cards.forEach((c) => {
        const d = Number(c.dataset.depth)
        c.style.transform =
          `perspective(1100px) translate3d(${(mx * 22 * d).toFixed(1)}px,${(my * 16 * d).toFixed(1)}px,${(d * 40).toFixed(0)}px) ` +
          `rotateY(${(mx * 12).toFixed(2)}deg) rotateX(${(-my * 9).toFixed(2)}deg)`
      })
      word.style.transform = `translate3d(${(-mx * 10).toFixed(1)}px,0,0)`
      lamp.style.transform = `translate3d(${(mx * 8).toFixed(1)}px,${(my * 6).toFixed(1)}px,0)`
      const moving = Math.abs(tx - mx) > 0.001 || Math.abs(ty - my) > 0.001
      raf = moving ? requestAnimationFrame(frame) : 0
    }
    const kick = () => {
      if (!reduce && fine && !raf) raf = requestAnimationFrame(frame)
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tx = (e.clientX / window.innerWidth) * 2 - 1
      ty = (e.clientY / window.innerHeight) * 2 - 1
      kick()
    }

    const start = () => hero.classList.add('is-on')
    const ready = document.fonts?.ready ?? Promise.resolve()
    ready.then(() => {
      fit()
      measure()
      requestAnimationFrame(start)
    })
    const fallback = window.setTimeout(start, 1500)

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => (fit(), measure())) : null
    ro?.observe(hero)
    if (!reduce && fine) window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      ro?.disconnect()
      window.clearTimeout(fallback)
      window.removeEventListener('pointermove', onMove)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section className="r5-hero" ref={heroRef}>
      <div className="r5-glow" />
      <div className="r5-copy">
        <p className="r5-lede">
          <SplitText text="Good things for a calmer desk, paid in one tap." by="words" className="r5-lede-main" />
          <span>Six well-made pieces with honest prices. Pay by card, UPI or wallet in under a minute.</span>
        </p>
        <div className="r5-ctas">
          <a className="r5-btn r5-btn-hot" href="#collection">
            Shop the collection
          </a>
          <Link className="r5-btn r5-btn-ghost" to="/dashboard">
            Open the merchant dashboard
          </Link>
        </div>
        <p className="r5-note">Stripe test mode. No real money moves.</p>
      </div>

      <div className="r5-stage" aria-hidden="true">
        <div className="r5-lamp" ref={lampRef}>
          <ProductArt productId="desk-lamp" accent="amber" bare />
        </div>
        {CARDS.map((c, i) => (
          <div key={c.cls} className={`r5-c ${c.cls.split(' ')[0]}`} data-depth={c.depth}>
            <div className="r5-drift" style={{ '--d': `${c.drift}s`, '--dd': `${c.delay}s` } as CSSProperties}>
              <div className={`r5-face ${c.tint ? 'r5-tcard' : ''} ${c.cls.includes('r5-chip') ? 'r5-chip' : ''}`} style={{ '--i': i } as CSSProperties}>
                {c.body}
              </div>
            </div>
          </div>
        ))}
      </div>

      <h1 className="r5-word" ref={wordRef} aria-label="Lumora">
        <span aria-hidden="true">
          <SplitText text="LUMORA" by="chars" />
        </span>
      </h1>
    </section>
  )
}
