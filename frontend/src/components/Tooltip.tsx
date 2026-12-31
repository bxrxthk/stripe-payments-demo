import { useEffect } from 'react'
import { prefersLessMotion } from '../lib/motion'

/**
 * Lumora's one tooltip: a small drop of lamp light. It grows out of the element it belongs to as
 * a bead, stretches and settles into a rounded glass pill, with a short neck that thins away and
 * a soft glow on the edge that faces the element, in the palette's own colour. Moving to a
 * neighbour, the same drop glides over and reshapes instead of closing and opening again.
 *
 * Anything can have one: give it data-tip="Words" (and data-tip-sub="a second line"), with
 * data-tip-side="right" to prefer a side and data-tip-touch to let a tap show it on phones (for
 * info and values only; buttons never need it). data-tip-clip shows the element's own text, only
 * when it's cut off. Charts and other drawings use tip.showAt() and tip.hide().
 */
type Side = 'top' | 'bottom' | 'left' | 'right'
type Show = { text: string; sub?: string; side?: Side; owner?: Element | string }

const WAIT_MS = 300
const GRACE_MS = 90
const GAP = 10
const EDGE = 8

let bubble: HTMLDivElement | null = null
let textEl: HTMLSpanElement | null = null
let subEl: HTMLSpanElement | null = null
let shown = false
let owner: Element | string | null = null
let waitTimer = 0
let hideTimer = 0
let hidePending = false
let watcher: MutationObserver | null = null

function ensure() {
  if (bubble || typeof document === 'undefined') return
  bubble = document.createElement('div')
  bubble.id = 'lumora-tip'
  bubble.className = 'tip'
  bubble.setAttribute('role', 'tooltip')
  bubble.setAttribute('popover', 'manual')
  textEl = document.createElement('span')
  textEl.className = 'tip-text'
  subEl = document.createElement('span')
  subEl.className = 'tip-sub'
  bubble.append(textEl, subEl)
  document.body.appendChild(bubble)
}

/**
 * The pill's width for words of a given natural width: rounded up with a pixel to spare, so a
 * label is never cut by a fraction of a pixel; past the limit, the words wrap onto a second line
 * instead of being cut off, since showing them whole is the point.
 */
export function pillWidth(natural: number, max: number) {
  const w = Math.ceil(natural) + 1
  return w > max ? { width: max, wrap: true } : { width: w, wrap: false }
}

let probe: HTMLDivElement | null = null
/**
 * The words' exact width on one line, fractions kept: measured on a hidden twin of the pill, so
 * the drop's own animation is neither skewing the measure nor restarted by it.
 */
function naturalWidth(b: HTMLDivElement) {
  if (!probe) {
    probe = document.createElement('div')
    probe.className = 'tip is-live is-measure'
    probe.setAttribute('aria-hidden', 'true')
    document.body.appendChild(probe)
  }
  probe.innerHTML = b.innerHTML
  const r = probe.getBoundingClientRect().width
  return r || parseFloat(getComputedStyle(probe).width) || 0
}

function place(rect: DOMRect, side: Side, glide: boolean) {
  const b = bubble!
  const vw = window.innerWidth
  const vh = window.innerHeight
  const prevW = parseFloat(b.style.width) || 0
  b.style.transition = 'none'
  const fit = pillWidth(naturalWidth(b), Math.min(260, vw - 16))
  b.classList.toggle('is-wrap', fit.wrap)
  // Gliding to longer words, the pill takes its new width at once (so no word is ever seen cut)
  // and only slides; to shorter words, it narrows as it slides.
  if (glide && prevW && fit.width < prevW) {
    b.style.width = `${prevW}px`
    void b.offsetWidth
    b.style.transition = ''
  } else {
    b.style.width = `${fit.width}px`
    void b.offsetWidth
    b.style.transition = glide ? 'translate 0.22s var(--r5-ease), opacity 0.12s' : ''
  }
  b.style.width = `${fit.width}px`
  const w = fit.width
  const h = Math.ceil(b.getBoundingClientRect().height / (currentScale(b) || 1))

  // Flip when the preferred side has no room, then keep the pill on screen
  let s = side
  if (s === 'top' && rect.top - h - GAP < EDGE) s = 'bottom'
  else if (s === 'bottom' && rect.bottom + h + GAP > vh - EDGE) s = 'top'
  else if (s === 'right' && rect.right + w + GAP > vw - EDGE) s = 'left'
  else if (s === 'left' && rect.left - w - GAP < EDGE) s = 'right'
  let x: number
  let y: number
  if (s === 'top' || s === 'bottom') {
    x = rect.left + rect.width / 2 - w / 2
    y = s === 'top' ? rect.top - h - GAP : rect.bottom + GAP
  } else {
    x = s === 'right' ? rect.right + GAP : rect.left - w - GAP
    y = rect.top + rect.height / 2 - h / 2
  }
  x = Math.min(Math.max(EDGE, x), vw - w - EDGE)
  y = Math.min(Math.max(EDGE, y), vh - h - EDGE)
  // Where the neck meets the element, along the pill's facing edge
  const neckX = Math.min(Math.max(14, rect.left + rect.width / 2 - x), w - 14)
  const neckY = Math.min(Math.max(12, rect.top + rect.height / 2 - y), h - 12)
  b.dataset.side = s
  b.style.setProperty('--neck-x', `${neckX}px`)
  b.style.setProperty('--neck-y', `${neckY}px`)
  b.style.translate = `${Math.round(x)}px ${Math.round(y)}px`
}

/** The drop's scale right now, so its height is read as it will settle. */
function currentScale(b: HTMLElement) {
  const t = getComputedStyle(b).transform
  const m = t && t !== 'none' ? t.match(/matrix\(([^,]+),[^,]+,[^,]+,([^,]+)/) : null
  return m ? Number(m[2]) : 1
}

function describe(el: Element | null, on: boolean) {
  if (!(el instanceof HTMLElement)) return
  if (on) {
    const text = textEl!.textContent ?? ''
    if (text && text !== el.getAttribute('aria-label')) el.setAttribute('aria-describedby', 'lumora-tip')
  } else if (el.getAttribute('aria-describedby') === 'lumora-tip') el.removeAttribute('aria-describedby')
}

let last: { rect: DOMRect; o: Show } | null = null
function open(rect: DOMRect, o: Show) {
  ensure()
  last = { rect, o }
  if (document.fonts && document.fonts.status !== 'loaded') {
    document.fonts.ready.then(() => {
      if (shown && last && bubble) place(last.rect, last.o.side ?? 'top', false)
    }).catch(() => {})
  }
  const b = bubble!
  window.clearTimeout(hideTimer)
  hidePending = false
  textEl!.textContent = o.text
  subEl!.textContent = o.sub ?? ''
  subEl!.hidden = !o.sub
  const calm = prefersLessMotion()
  const glide = shown && !calm
  if (!shown) {
    try {
      if (b.matches(':popover-open')) b.hidePopover()
      b.showPopover?.()
    } catch {
      // no popover support: the layer sits on top by z-index
    }
  }
  b.classList.add('is-live')
  place(rect, o.side ?? 'top', glide)
  b.classList.toggle('is-calm', calm)
  b.classList.remove('is-out')
  if (!shown) {
    b.classList.remove('is-in')
    void b.offsetWidth
    b.classList.add('is-in')
  } else if (glide) {
    // A fresh neck toward the new element as it glides over
    b.classList.remove('is-glide')
    void b.offsetWidth
    b.classList.add('is-glide')
  }
  shown = true
}

function close(now = false) {
  window.clearTimeout(waitTimer)
  window.clearTimeout(hideTimer)
  const done = () => {
    hidePending = false
    if (!bubble) return
    describe(typeof owner === 'string' ? null : owner, false)
    watcher?.disconnect()
    watcher = null
    owner = null
    shown = false
    bubble.classList.remove('is-in', 'is-glide')
    bubble.classList.add('is-out')
    window.setTimeout(() => {
      if (!shown && bubble) {
        bubble.classList.remove('is-out', 'is-live')
        try {
          bubble.hidePopover?.()
        } catch {
          // already hidden
        }
      }
    }, 120)
  }
  if (now) done()
  else {
    hidePending = true
    hideTimer = window.setTimeout(done, GRACE_MS)
  }
}

/** The words a person can actually see on the element right now (not clipped, faded or hidden). */
function visibleText(el: HTMLElement): string {
  if (typeof document.createTreeWalker !== 'function' || typeof el.innerText !== 'string') return el.textContent ?? ''
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  let out = ''
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const p = n.parentElement
    if (!p) continue
    const r = p.getBoundingClientRect()
    const cs = getComputedStyle(p)
    if (r.width < 2 || r.height < 2 || cs.opacity === '0' || cs.visibility === 'hidden' || cs.clip === 'rect(0px, 0px, 0px, 0px)') continue
    out += n.textContent
  }
  return out
}

function tipFor(el: HTMLElement): Show | null {
  let text = el.dataset.tip ?? ''
  if (el.hasAttribute('data-tip-clip')) {
    if (el.scrollWidth <= el.clientWidth + 1) return null
    text = text || (el.textContent ?? '').trim()
  }
  if (!text) return null
  // No tooltip that only repeats a label already on screen
  if (!el.hasAttribute('data-tip-clip') && visibleText(el).trim() === text) return null
  return { text, sub: el.dataset.tipSub, side: (el.dataset.tipSide as Side) || 'top', owner: el }
}

function showFor(el: HTMLElement, wait: number) {
  const o = tipFor(el)
  if (!o) return
  window.clearTimeout(waitTimer)
  window.clearTimeout(hideTimer)
  const go = () => {
    if (owner && owner !== el) describe(typeof owner === 'string' ? null : owner, false)
    owner = el
    open(el.getBoundingClientRect(), o)
    describe(el, true)
    // The words can change while it shows (Copy becomes Copied)
    watcher?.disconnect()
    watcher = new MutationObserver(() => {
      const n = tipFor(el)
      if (n && owner === el) open(el.getBoundingClientRect(), n)
    })
    watcher.observe(el, { attributes: true, attributeFilter: ['data-tip', 'data-tip-sub'] })
  }
  if (shown || wait === 0) go()
  else waitTimer = window.setTimeout(go, wait)
}

/** For drawings without elements to point at, like the chart's bars and line. */
export const tip = {
  showAt(rect: DOMRect, o: Show) {
    window.clearTimeout(waitTimer)
    owner = o.owner ?? 'drawing'
    open(rect, o)
  },
  hide(o?: Element | string) {
    if (!o || owner === o) close()
  },
}

const target = (e: Event) => (e.target instanceof Element ? (e.target.closest('[data-tip], [data-tip-clip]') as HTMLElement | null) : null)

/** Mounted once, near the top of the app: it watches for elements with a tip. */
export function TooltipLayer() {
  useEffect(() => {
    ensure()
    let touchTimer = 0
    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const el = target(e)
      if (el && el !== owner) showFor(el, WAIT_MS)
    }
    const out = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const el = target(e)
      if (!el) return
      const next = e.relatedTarget instanceof Element ? e.relatedTarget.closest('[data-tip], [data-tip-clip]') : null
      if (next === el) return
      if (!next) {
        window.clearTimeout(waitTimer)
        if (owner === el) close()
      }
    }
    // It stays while the pointer rests on it, though it never takes the click
    let onBubble = false
    const move = (e: PointerEvent) => {
      if (!shown || !bubble) return
      const r = bubble.getBoundingClientRect()
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      if (inside && hidePending) {
        window.clearTimeout(hideTimer)
        hidePending = false
        onBubble = true
      } else if (!inside && onBubble) {
        onBubble = false
        const under = document.elementFromPoint(e.clientX, e.clientY)
        if (!(owner instanceof Element && under && owner.contains(under))) close()
      }
    }
    const focus = (e: FocusEvent) => {
      const el = target(e)
      if (!el) return
      let visible = true
      try {
        visible = el.matches(':focus-visible')
      } catch {
        // older browsers
      }
      if (visible) showFor(el, 0)
    }
    const blur = (e: FocusEvent) => {
      if (target(e) === owner) close()
    }
    const down = (e: PointerEvent) => {
      const el = target(e)
      if (e.pointerType === 'touch' && el?.hasAttribute('data-tip-touch')) {
        window.clearTimeout(touchTimer)
        showFor(el, 0)
        touchTimer = window.setTimeout(() => close(), 2600)
        return
      }
      if (shown && typeof owner !== 'string') close(true)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && shown) close(true)
    }
    const scroll = () => {
      if (shown) close(true)
    }
    window.addEventListener('resize', scroll)
    document.addEventListener('pointerover', over)
    document.addEventListener('pointerout', out)
    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('focusin', focus)
    document.addEventListener('focusout', blur)
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', scroll, { capture: true, passive: true })
    return () => {
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerout', out)
      document.removeEventListener('pointermove', move)
      document.removeEventListener('focusin', focus)
      document.removeEventListener('focusout', blur)
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', scroll, { capture: true })
      window.removeEventListener('resize', scroll)
      close(true)
    }
  }, [])
  return null
}

/** For tests: what the tooltip says right now, and whether it shows. */
export function tipState() {
  return { shown, text: textEl?.textContent ?? '', sub: subEl?.textContent ?? '', side: bubble?.dataset.side, owner }
}
