import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckIcon, CopyIcon } from './Icons'
import { Wordmark } from './Wordmark'
import { IN_MEMORY_ROUTES } from '../lib/env'
import { FROM_PORTFOLIO } from '../lib/visit'

/** Stripe's test Visa. Any future date and any three-digit CVC work with it. */
const TEST_CARD = '4242 4242 4242 4242'
/** What the demo is really built with: the frontend's and the backend's main parts. */
const BUILT_WITH = ['Stripe', 'React', 'Spring Boot']
/** Barry's Fiverr page, as he gave it. Change it here only. */
export const CONTACT_URL = 'https://www.fiverr.com/s/50V0xVb'

/** Copy the test card number, with a moment of "Copied" to say it worked. */
function CopyCard() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(t)
  }, [copied])
  return (
    <button
      type="button"
      className="sf-copy"
      onClick={() => navigator.clipboard?.writeText(TEST_CARD.replace(/ /g, '')).then(() => setCopied(true), () => {})}
      aria-label={`Copy test card number ${TEST_CARD}`}
      data-tip={copied ? 'Copied' : 'Copy card number'}
    >
      <span className="sf-card-num">{TEST_CARD}</span>
      {copied ? <CheckIcon width={16} height={16} /> : <CopyIcon width={16} height={16} />}
      <span className="sr-only" aria-live="polite">
        {copied ? 'Copied' : ''}
      </span>
    </button>
  )
}

/**
 * The shop's footer, written for whoever is looking at the demo: a test card to try a payment
 * with, what it's built with, the links, and who made it. The big outlined LUMORA closes the page.
 */
export function ShopFooter() {
  return (
    <footer className="r5-footer">
      <div className="container sf-grid">
        <section className="sf-col" aria-labelledby="sf-try">
          <h2 id="sf-try" className="sf-h">Try a payment</h2>
          <CopyCard />
          <p className="sf-note">Any future date and any 3-digit CVC.</p>
        </section>
        <section className="sf-col" aria-labelledby="sf-built">
          <h2 id="sf-built" className="sf-h">Built with</h2>
          <ul className="sf-stack">
            {BUILT_WITH.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
        <nav className="sf-col" aria-label="Footer">
          <h2 className="sf-h" aria-hidden="true">Links</h2>
          <a href="#collection">Shop</a>
          <a href="#how">How it works</a>
          <Link to="/dashboard">Dashboard</Link>
          {/* The claude.ai preview has no address bar, so it gets a way to see the 404 page.
              On the hosted demo any made-up address shows it. */}
          {IN_MEMORY_ROUTES && <Link to="/preview-404">Page not found</Link>}
        </nav>
      </div>
      {/* Visitors from Barry's portfolio site (?from=portfolio) don't see the freelance contact
          button; everyone else does. */}
      <div className={`container sf-made ${FROM_PORTFOLIO ? 'is-plain' : ''}`}>
        <p>Made by Bharathkumar K</p>
        {!FROM_PORTFOLIO && (
          <a className="r5-btn r5-btn-hot sf-contact" href={CONTACT_URL} target="_blank" rel="noopener noreferrer">
            Get in touch
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
      <div className="r5-outline">
        <Wordmark />
      </div>
    </footer>
  )
}
