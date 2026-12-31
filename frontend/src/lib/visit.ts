/**
 * Where this visit came from. A link from Barry's portfolio site adds ?from=portfolio; that visit
 * then hides the freelance contact button, for every page and after a refresh, until the tab is
 * closed (sessionStorage). A plain visit in a new tab shows everything as usual.
 *
 * Read once when the app loads, before the first render, so the button never flashes.
 */
const KEY = 'lumora.from'

export function readVisitSource(search = typeof window === 'undefined' ? '' : window.location.search): 'portfolio' | null {
  try {
    if (new URLSearchParams(search).get('from') === 'portfolio') {
      window.sessionStorage.setItem(KEY, 'portfolio')
      return 'portfolio'
    }
    return window.sessionStorage.getItem(KEY) === 'portfolio' ? 'portfolio' : null
  } catch {
    // Storage blocked: go by the address alone
    return new URLSearchParams(search).get('from') === 'portfolio' ? 'portfolio' : null
  }
}

export const FROM_PORTFOLIO = readVisitSource() === 'portfolio'
