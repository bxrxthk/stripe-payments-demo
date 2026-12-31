import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from '../../lib/motion'
import { SplitText } from '../motion/SplitText'
import { a, ReaderDevice, Tick, useScenePlay, v } from './ReaderScene'

/**
 * Round 5 hero: a contactless card taps a payment reader, the screen turns to a tick, and the
 * payment pieces appear around it: today's sales, the order confirmation, the receipt and a
 * US dollar to rupee card. Sample figures only; they match the catalog prices and the 8% tax.
 *
 * The CSS draws the finished picture. Motion is only added on top (class is-armed), once, when the
 * scene is in view, and moves only transform and opacity. With less motion asked for, the
 * finished picture shows straight away. Every colour reads a --pc-* palette variable.
 */


/** The scene, drawn in em so one font-size scales the whole picture. --o is the reader's middle. */
function Scene({ sceneRef }: { sceneRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div className="hs-scene hs-play" ref={sceneRef} aria-hidden="true">
      <div className="hs-o">
        <ReaderDevice before="Halo Desk Lamp" figure="$96.12" />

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
  useScenePlay(sceneRef, reduce)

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
