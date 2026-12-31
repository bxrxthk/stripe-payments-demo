import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from '../../lib/motion'
import { SplitText } from '../motion/SplitText'

/**
 * Round 5 hero: a contactless card taps a payment reader, the screen turns to a tick, and the
 * payment pieces appear around it: today's sales, the order confirmation, the receipt and a
 * US dollar to rupee card. Sample figures only; they match the catalog prices and the 8% tax.
 *
 * The CSS draws the finished picture. Motion is only added on top (class is-armed), once, when the
 * scene is in view, and moves only transform and opacity. With less motion asked for, the
 * finished picture shows straight away. Every colour reads a --pc-* palette variable.
 */

/** Style for one animated piece: keyframes, duration, delay, plus any extra variables. */
const a = (n: string, t: number, dl: number, more: Record<string, string> = {}) =>
  ({ '--n': n, '--t': `${t}s`, '--dl': `${dl}s`, ...more }) as CSSProperties
const v = (vars: Record<string, string>) => vars as CSSProperties

function Tick({ width = 4 }: { width?: number }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21l6 6 11-13" />
    </svg>
  )
}

function Reader() {
  return (
    <svg className="hs-reader" viewBox="0 0 300 240" fill="none">
      <defs>
        <linearGradient id="hs-gs" gradientUnits="userSpaceOnUse" x1="-123.7" y1="0" x2="123.7" y2="0">
          <stop offset="0" stopColor="rgb(var(--pc-8f7a68, 143 122 104))" />
          <stop offset=".05" stopColor="rgb(var(--pc-c9b5a2, 201 181 162))" />
          <stop offset="0.38" stopColor="rgb(var(--pc-b39e8b, 179 158 139))" />
          <stop offset="0.47" stopColor="rgb(var(--pc-d8c6b4, 216 198 180))" />
          <stop offset="0.59" stopColor="rgb(var(--pc-85705f, 133 112 95))" />
          <stop offset="1" stopColor="rgb(var(--pc-594839, 89 72 57))" />
        </linearGradient>
        <linearGradient id="hs-gt" gradientUnits="userSpaceOnUse" x1="-90" y1="-80" x2="80" y2="90">
          <stop offset="0" stopColor="rgb(var(--pc-fffaf5, 255 250 245))" />
          <stop offset="1" stopColor="rgb(var(--pc-cdb9a7, 205 185 167))" />
        </linearGradient>
        <linearGradient id="hs-gi" gradientUnits="userSpaceOnUse" x1="-90" y1="-80" x2="80" y2="90">
          <stop offset="0" stopColor="rgb(var(--pc-f6e8da, 246 232 218))" />
          <stop offset="1" stopColor="rgb(var(--pc-dccab9, 220 202 185))" />
        </linearGradient>
        <linearGradient id="hs-gg" gradientUnits="userSpaceOnUse" x1="-40" y1="-20" x2="60" y2="80">
          <stop offset="0" stopColor="rgb(var(--pc-33261c, 51 38 28))" />
          <stop offset=".55" stopColor="rgb(var(--pc-1a120d, 26 18 13))" />
          <stop offset="1" stopColor="rgb(var(--pc-120c08, 18 12 8))" />
        </linearGradient>
      </defs>
      <g transform="translate(150 110)">
        <path d="M-120.9 -19.9L-120.6 -22.1L-119.8 -24.1L-118.6 -26.1L-116.9 -28.0L-114.9 -29.8L-112.4 -31.5L-109.5 -33.1L-106.1 -34.6L-101.5 -36.3L-15.9 -64.5L-11.1 -65.9L-7.2 -66.9L-3.4 -67.5L0.2 -67.8L3.8 -67.8L7.2 -67.6L10.6 -67.1L13.8 -66.4L16.8 -65.4L19.7 -64.1L22.5 -62.6L25.0 -60.8L27.5 -58.6L30.1 -55.8L115.6 43.8L117.9 46.8L119.4 49.2L120.3 51.6L120.9 53.8L120.9 56.0L120.9 58.0L120.6 60.1L119.8 62.2L118.6 64.2L116.9 66.1L114.9 67.9L112.4 69.6L109.5 71.2L106.1 72.7L101.5 74.3L15.9 102.6L11.1 104.0L7.2 104.9L3.4 105.5L-0.2 105.8L-3.8 105.9L-7.2 105.7L-10.6 105.2L-13.8 104.4L-16.8 103.4L-19.7 102.1L-22.5 100.6L-25.0 98.8L-27.5 96.7L-30.1 93.8L-115.6 -5.8L-117.9 -8.7L-119.4 -11.2L-120.3 -13.5L-120.9 -15.8L-120.9 -18.0Z" fill="#000" opacity=".55" />
        <path d="M-123.7 -38.2L-123.3 -40.5L-122.5 -42.7L-121.2 -44.8L-119.5 -46.8L-117.3 -48.7L-114.7 -50.5L-111.6 -52.2L-108.0 -53.8L-103.1 -55.5L-16.6 -84.1L-11.6 -85.6L-7.4 -86.6L-3.4 -87.2L0.5 -87.5L4.2 -87.6L7.9 -87.3L11.4 -86.8L14.8 -86.0L18.0 -85.0L21.1 -83.6L24.0 -82.0L26.7 -80.1L29.3 -77.8L32.1 -74.8L118.0 25.3L120.5 28.5L122.0 31.1L123.1 33.5L123.6 35.9L123.7 38.2L123.7 56.3L123.3 58.6L122.5 60.7L121.2 62.8L119.5 64.9L117.3 66.8L114.7 68.6L111.6 70.2L108.0 71.8L103.1 73.6L16.6 102.1L11.6 103.6L7.4 104.6L3.4 105.2L-0.5 105.6L-4.2 105.6L-7.9 105.4L-11.4 104.9L-14.8 104.1L-18.0 103.0L-21.1 101.7L-24.0 100.1L-26.7 98.1L-29.3 95.9L-32.1 92.9L-118.0 -7.3L-120.5 -10.4L-122.0 -13.0L-123.1 -15.5L-123.6 -17.9L-123.7 -20.2Z" fill="url(#hs-gs)" />
        <path d="M15.7 94.2L104.0 65.1" stroke="rgb(var(--pc-2a1f17, 42 31 23))" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M-16.6 -84.1L-11.6 -85.6L-7.4 -86.6L-3.4 -87.2L0.5 -87.5L4.2 -87.6L7.9 -87.3L11.4 -86.8L14.8 -86.0L18.0 -85.0L21.1 -83.6L24.0 -82.0L26.7 -80.1L29.3 -77.8L32.1 -74.8L118.0 25.3L120.5 28.5L122.0 31.1L123.1 33.5L123.6 35.9L123.7 38.3L123.3 40.5L122.5 42.7L121.2 44.8L119.5 46.8L117.3 48.7L114.7 50.5L111.6 52.2L108.0 53.8L103.1 55.5L16.6 84.1L11.6 85.6L7.4 86.6L3.4 87.2L-0.5 87.5L-4.2 87.6L-7.9 87.3L-11.4 86.8L-14.8 86.0L-18.0 85.0L-21.1 83.6L-24.0 82.0L-26.7 80.1L-29.3 77.8L-32.1 74.8L-118.0 -25.3L-120.5 -28.5L-122.0 -31.1L-123.1 -33.5L-123.6 -35.9L-123.7 -38.3L-123.3 -40.5L-122.5 -42.7L-121.2 -44.8L-119.5 -46.8L-117.3 -48.7L-114.7 -50.5L-111.6 -52.2L-108.0 -53.8L-103.1 -55.5Z" fill="url(#hs-gt)" />
        <path d="M-15.1 -82.1L-10.6 -83.4L-6.8 -84.3L-3.2 -84.9L0.3 -85.2L3.7 -85.3L7.0 -85.0L10.2 -84.6L13.3 -83.8L16.2 -82.9L19.0 -81.7L21.6 -80.2L24.1 -78.5L26.4 -76.4L28.9 -73.7L114.5 26.1L116.8 28.9L118.2 31.3L119.1 33.5L119.6 35.7L119.7 37.8L119.3 39.8L118.6 41.8L117.4 43.7L115.9 45.5L113.9 47.2L111.5 48.9L108.7 50.4L105.4 51.9L101.1 53.4L15.1 81.7L10.6 83.1L6.8 84.0L3.2 84.6L-0.3 84.9L-3.7 84.9L-7.0 84.7L-10.2 84.3L-13.3 83.5L-16.2 82.6L-19.0 81.4L-21.6 79.9L-24.1 78.2L-26.4 76.1L-28.9 73.4L-114.5 -26.4L-116.8 -29.2L-118.2 -31.6L-119.1 -33.8L-119.6 -36.0L-119.7 -38.1L-119.3 -40.1L-118.6 -42.1L-117.4 -44.0L-115.9 -45.8L-113.9 -47.6L-111.5 -49.2L-108.7 -50.7L-105.4 -52.2L-101.1 -53.7Z" fill="url(#hs-gi)" />
        <path d="M37.5 -23.6L40.3 -24.4L42.6 -25.0L44.8 -25.3L47.0 -25.5L49.1 -25.6L51.1 -25.4L53.1 -25.1L54.9 -24.7L56.7 -24.1L58.5 -23.4L60.1 -22.5L61.6 -21.4L63.0 -20.1L64.6 -18.5L104.9 28.6L106.3 30.3L107.2 31.8L107.8 33.1L108.1 34.5L108.1 35.8L107.9 37.0L107.4 38.2L106.7 39.4L105.8 40.5L104.6 41.6L103.1 42.6L101.4 43.5L99.4 44.4L96.7 45.4L6.6 75.1L3.8 75.9L1.5 76.4L-0.7 76.8L-2.9 77.0L-4.9 77.0L-7.0 76.9L-8.9 76.6L-10.8 76.2L-12.6 75.6L-14.3 74.8L-15.9 73.9L-17.4 72.9L-18.9 71.6L-20.4 69.9L-60.8 22.9L-62.2 21.1L-63.0 19.7L-63.6 18.3L-63.9 17.0L-64.0 15.7L-63.8 14.4L-63.3 13.2L-62.6 12.0L-61.6 10.9L-60.4 9.9L-59.0 8.9L-57.3 7.9L-55.2 7.0L-52.5 6.1Z" fill="rgb(var(--pc-8f7a68, 143 122 104))" />
        <path d="M38.3 -21.1L40.8 -21.9L42.9 -22.4L44.8 -22.7L46.8 -22.9L48.7 -22.9L50.5 -22.8L52.2 -22.5L53.9 -22.1L55.6 -21.6L57.1 -20.9L58.5 -20.1L59.9 -19.2L61.2 -18.0L62.6 -16.5L102.5 30.0L103.7 31.6L104.5 32.9L105.0 34.1L105.3 35.3L105.3 36.4L105.1 37.6L104.7 38.7L104.1 39.7L103.2 40.7L102.1 41.7L100.8 42.6L99.3 43.4L97.5 44.2L95.1 45.1L5.9 74.5L3.4 75.2L1.3 75.7L-0.7 76.1L-2.6 76.2L-4.5 76.3L-6.3 76.1L-8.1 75.9L-9.8 75.5L-11.4 74.9L-13.0 74.3L-14.4 73.5L-15.8 72.5L-17.1 71.4L-18.5 69.9L-58.4 23.3L-59.6 21.8L-60.4 20.5L-60.9 19.3L-61.2 18.1L-61.2 16.9L-61.0 15.8L-60.6 14.7L-60.0 13.6L-59.1 12.6L-58.0 11.7L-56.7 10.8L-55.2 9.9L-53.3 9.1L-50.9 8.3Z" fill="url(#hs-gg)" />
        <path d="M-59.6 8.4L-20.8 -4.4L-28.0 59.8L-54.3 29.1Z" fill="rgb(var(--pc-fff4ea, 255 244 234))" opacity=".05" />
      </g>
    </svg>
  )
}

/** The scene, drawn in em so one font-size scales the whole picture. --o is the reader's middle. */
function Scene({ sceneRef }: { sceneRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div className="hs-scene" ref={sceneRef} aria-hidden="true">
      <div className="hs-o">
        <div className="hs-dev" data-d=".25">
          <div className="hs-ring hs-anim" style={a('hs-fade', 1.6, 2)}>
            <div className="hs-plane">
              <i style={v({ '--w': '32em' })} />
              <i className="hs-far" style={v({ '--w': '44em' })} />
            </div>
          </div>
          <div className="hs-anim" style={a('hs-rise', 0.9, 0)}>
            <div className="hs-shade">
              <div className="hs-plane">
                <i />
              </div>
            </div>
            <Reader />
            <div className="hs-screen">
              <div className="hs-plane">
                <div className="hs-was hs-anim" style={a('hs-out', 0.2, 2.2, { '--e': 'linear' })}>
                  <span style={{ top: '1.5em' }}>Halo Desk Lamp</span>
                  <strong style={{ top: '1.12em' }}>$96.12</strong>
                  <span style={{ top: '6.9em' }}>Tap to pay</span>
                </div>
                <div>
                  <u className="hs-anim" style={a('hs-grow', 0.5, 2.32)}>
                    <Tick />
                  </u>
                  <strong className="hs-anim" style={{ ...a('hs-fade', 0.35, 2.36), top: '1.88em' }}>
                    $96.12
                  </strong>
                  <span className="hs-anim" style={{ ...a('hs-fade', 0.35, 2.44), top: '8.2em' }}>
                    Paid
                  </span>
                </div>
              </div>
            </div>
            <div className="hs-led">
              <div className="hs-plane">
                {[1.96, 2.04, 2.12, 2.2].map((dl) => (
                  <i key={dl} className="hs-anim" style={a('hs-fade', 0.16, dl)} />
                ))}
              </div>
            </div>
          </div>
          <div className="hs-ring hs-wave">
            <div className="hs-plane">
              <i className="hs-anim" style={a('hs-wave', 1.3, 1.98, { '--w': '30em' })} />
              <i className="hs-anim" style={a('hs-wave', 1.6, 2.1, { '--w': '44em' })} />
            </div>
          </div>
          <div className="hs-cshade hs-anim" style={a('hs-cshade', 2.7, 0.5)}>
            <div className="hs-plane">
              <i />
            </div>
          </div>
          <div className="hs-pay hs-anim" style={a('hs-card', 2.7, 0.5)}>
            <div className="hs-bob">
              <div className="hs-plane">
                <div className="hs-card">
                  <b>Lumora</b>
                  <em>Test card</em>
                  <s />
                  <q className="hs-card-num" aria-label="4242 4242 4242 4242">
                    <span>4242</span>
                    <span>4242</span>
                    <span>4242</span>
                    <span>4242</span>
                  </q>
                  <small>Test shopper</small>
                  <small>12 / 34</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="hs-f hs-dark hs-today" data-d=".9" style={v({ '--sx': '9em', '--sy': '-9em' })}>
          <div className="hs-anim" style={a('hs-pop', 0.8, 2.75, { '--fx': '-7em', '--fy': '4em' })}>
            <p className="hs-k">Today</p>
            <p className="hs-up hs-anim" style={a('hs-grow', 0.5, 3.5)}>
              +$96.12
            </p>
            <p className="hs-n">
              <i className="hs-was hs-anim" style={a('hs-oldsum', 0.45, 3.35)}>
                $1,188.38
              </i>
              <i className="hs-anim" style={a('hs-newsum', 0.6, 3.42)}>
                $1,284.50
              </i>
            </p>
            <div className="hs-split">
              <i />
              <i />
              <i />
            </div>
            <div className="hs-key">
              <p className="hs-k" style={v({ '--c': 'var(--r5-ember)' })}>
                Card
              </p>
              <p className="hs-k" style={v({ '--c': 'var(--r5-glow)' })}>
                UPI
              </p>
              <p className="hs-k" style={v({ '--c': 'rgb(var(--pc-fff4ea, 255 244 234) / .42)' })}>
                Wallet
              </p>
            </div>
          </div>
        </div>

        <div className="hs-f hs-dark hs-order" data-d="1.2" style={v({ '--sx': '14em', '--sy': '0em' })}>
          <div className="hs-anim" style={a('hs-pop', 0.8, 2.55, { '--fx': '-7em', '--fy': '0em' })}>
            <i className="hs-tick">
              <Tick />
            </i>
            <p>Order confirmed</p>
            <p className="hs-k">Receipt sent by email</p>
          </div>
        </div>

        <div className="hs-f hs-light hs-receipt" data-d="1.4" style={v({ '--sx': '10em', '--sy': '9em' })}>
          <div className="hs-anim" style={a('hs-pop', 0.8, 2.85, { '--fx': '-7em', '--fy': '-5em' })}>
            <i className="hs-tick">
              <Tick width={5} />
            </i>
            <p className="hs-h">Payment received</p>
            <p className="hs-n">$96.12</p>
            <hr />
            <div className="hs-a">
              <p className="hs-k">Halo Desk Lamp</p>
              <p className="hs-k">$89.00</p>
            </div>
            <div className="hs-b">
              <p className="hs-k">Tax</p>
              <p className="hs-k">$7.12</p>
            </div>
          </div>
        </div>

        <div className="hs-f hs-dark hs-fx" data-d="1.1" style={v({ '--sx': '-10em', '--sy': '9em' })}>
          <div className="hs-anim" style={a('hs-pop', 0.8, 2.65, { '--fx': '7em', '--fy': '-5em' })}>
            <div className="hs-usd">
              <i className="hs-coin">$</i>
              <p>USD</p>
              <p className="hs-n">96.12</p>
            </div>
            <i className="hs-link" />
            <i className="hs-spark hs-anim" style={a('hs-spark', 0.7, 3.2)} />
            <div className="hs-inr">
              <i className="hs-coin">₹</i>
              <p>INR</p>
              <p className="hs-n hs-anim" style={a('hs-newsum', 0.6, 3.65)}>
                8,213.45
              </p>
            </div>
            <hr />
            <p className="hs-k hs-r">1 USD = 85.45 INR</p>
            <p className="hs-k hs-r2">Held 10 min</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function HeroStage() {
  const heroRef = useRef<HTMLElement>(null)
  const wordRef = useRef<HTMLHeadingElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  // The wordmark spans the hero, and the letters and headline words come in once the font is in.
  useEffect(() => {
    const hero = heroRef.current
    const word = wordRef.current
    if (!hero || !word) return
    const fit = () => {
      word.style.fontSize = ''
      const base = parseFloat(getComputedStyle(word).fontSize)
      if (!word.offsetWidth) return
      const size = Math.min((base * (hero.clientWidth - 32) * 0.98) / word.offsetWidth, hero.clientHeight * 0.46)
      word.style.fontSize = `${size.toFixed(1)}px`
    }
    const start = () => hero.classList.add('is-on')
    const ready = document.fonts?.ready ?? Promise.resolve()
    ready.then(() => {
      fit()
      requestAnimationFrame(start)
    })
    const fallback = window.setTimeout(start, 1500)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    ro?.observe(hero)
    return () => {
      ro?.disconnect()
      window.clearTimeout(fallback)
    }
  }, [])

  // The card's tap plays once, when the scene is in view. No motion: the finished picture.
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    if (reduce) {
      scene.classList.remove('is-armed', 'is-on')
      return
    }
    scene.classList.add('is-armed')
    const start = () => scene.classList.add('is-on')
    let seen: IntersectionObserver | null = null
    let alive = true
    const fallback = new Promise((r) => window.setTimeout(r, 1500))
    Promise.race([document.fonts?.ready ?? Promise.resolve(), fallback]).then(() => {
      if (!alive) return
      if (typeof IntersectionObserver === 'undefined') return start()
      seen = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            start()
            seen?.disconnect()
          }
        },
        { threshold: 0.4 },
      )
      seen.observe(scene)
    })
    return () => {
      alive = false
      seen?.disconnect()
    }
  }, [reduce])

  // The mouse moves the pieces a little, on computers only. Nothing runs on a phone or tablet.
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || reduce) return
    if (!(window.matchMedia?.('(min-width: 1180px) and (hover: hover) and (pointer: fine)').matches ?? false)) return
    const parts = Array.from(scene.querySelectorAll<HTMLElement>('[data-d]')).map((el) => [el, Number(el.dataset.d)] as const)
    let tx = 0
    let ty = 0
    let x = 0
    let y = 0
    let raf = 0
    const step = () => {
      x += (tx - x) * 0.08
      y += (ty - y) * 0.08
      for (const [el, d] of parts) el.style.transform = `translate3d(${(x * 12 * d).toFixed(2)}px,${(y * 9 * d).toFixed(2)}px,0)`
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tx = (e.clientX / window.innerWidth) * 2 - 1
      ty = (e.clientY / window.innerHeight) * 2 - 1
      if (!raf) raf = requestAnimationFrame(step)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (raf) cancelAnimationFrame(raf)
      for (const [el] of parts) el.style.transform = ''
    }
  }, [reduce])

  return (
    <section className="r5-hero" ref={heroRef}>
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

      <Scene sceneRef={sceneRef} />

      <h1 className="r5-word" ref={wordRef} aria-label="Lumora">
        <span aria-hidden="true">
          <SplitText text="LUMORA" by="chars" />
        </span>
      </h1>
    </section>
  )
}
