import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ReaderDevice, useScenePlay } from '../components/hero/ReaderScene'
import { useReducedMotion } from '../lib/motion'

/**
 * Page not found: the hero's card reader again, but the test card is declined. The screen shows
 * 404, not an amount, and the words say plainly that the page is missing and nothing was charged.
 */
export function NotFoundPage() {
  const sceneRef = useRef<HTMLDivElement>(null)
  useScenePlay(sceneRef, useReducedMotion())
  return (
    <section className="nf" aria-labelledby="nf-title">
      <div className="nf-copy">
        <p className="nf-kicker">Error 404</p>
        <h1 id="nf-title">This page doesn't exist.</h1>
        <p className="nf-line">The link may be old or mistyped. Nothing was charged: only the page is missing.</p>
        <div className="nf-ctas">
          <Link to="/" className="r5-btn r5-btn-hot">
            Back to the shop
          </Link>
          <Link to="/dashboard" className="nf-quiet">
            Open the dashboard
          </Link>
        </div>
      </div>
      <div className="nf-scene hs-play" ref={sceneRef} aria-hidden="true">
        <div className="hs-o">
          <ReaderDevice result="declined" before="Lumora" figure="404" />
        </div>
      </div>
    </section>
  )
}
