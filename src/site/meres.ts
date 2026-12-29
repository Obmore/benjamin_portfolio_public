import { SITE_URL } from '../content/alapadatok.ts'
import { ANALITIKA, type Analitika } from '../content/beallitasok.ts'

// Cookieless visitor analytics (Umami Cloud, see ANALITIKA in src/content/beallitasok.ts): the loader, the button-click
// events and the reading depth. All are small and never throw: a missing or blocked script must not change how the page works.

/**
 * The only host that sends measurements: the canonical site host (ev.ottbenjamin.hu since the 2026-12-14 domain split; a subdomain has no
 * www form). Local runs, previews, tests and the career site on the apex send nothing.
 */
const GAZDA = new URL(SITE_URL).hostname
const ELES_GAZDAK = [GAZDA]

/** The visitor's opt-out signals (Do Not Track, Global Privacy Control). Any one of them keeps the script away. */
export interface Jelzesek {
  doNotTrack?: string | null
  globalPrivacyControl?: boolean
}
function kikapcsolt(nav: Jelzesek, win: Jelzesek): boolean {
  return nav.doNotTrack === '1' || win.doNotTrack === '1' || nav.globalPrivacyControl === true
}

/**
 * Adds the analytics script to the head on a production host unless the visitor sent an opt-out signal; returns the element,
 * or null when nothing was added. data-do-not-track is Umami's own switch (also honoured by the script itself). data-exclude-hash: Umami keeps a #fragment as part of the path, so a visit that
 * arrives at /weboldal/#egyedi would be another page than /weboldal/ in every list and funnel.
 */
export function mereshezBetolt(beallitas: Analitika | null, gazda: string, doc: Document, nav: Jelzesek = {}, win: Jelzesek = {}): HTMLScriptElement | null {
  if (!beallitas || !ELES_GAZDAK.includes(gazda) || kikapcsolt(nav, win)) return null
  const jel = doc.createElement('script')
  // A script inserted by script is async by default and `defer` does nothing on it: async is the honest setting.
  jel.async = true
  jel.src = beallitas.szkript
  jel.setAttribute('data-website-id', beallitas.azonosito)
  jel.setAttribute('data-do-not-track', 'true')
  jel.setAttribute('data-exclude-hash', 'true')
  doc.head.appendChild(jel)
  return jel
}

/**
 * One delegated click listener: a click inside an element with data-esemeny reports that value. Not data-umami-event: with
 * that attribute Umami stops the element's other listeners, and the tab and copy handlers must keep working. The listener
 * only reads; it never prevents the default action, so links and mailto addresses open as before. `elotte` runs before a report: the reading depth so far, so that a click follows its section.
 */
export function esemenyKovetes(doc: Document, win: Window & { umami?: { track?: (nev: string) => unknown } }, elotte: () => void = () => {}): void {
  doc.addEventListener(
    'click',
    (e) => {
      try {
        const cel = e.target instanceof Element ? e.target.closest('[data-esemeny]') : null
        const nev = cel?.getAttribute('data-esemeny')
        if (!nev) return
        elotte()
        win.umami?.track?.(nev)
      } catch {
        /* a measuring failure must never reach the visitor */
      }
    },
    { capture: true, passive: true },
  )
}

/** A section counts as reached when its top has come above this share of the window's height (measured from the top). */
const VONAL = 0.6
/** The page's position is looked at this long after a scroll (or the load), so at most once in this time. */
const MINTA_MS = 1000

/**
 * How many of the page's sections (in page order) have been reached: up to the deepest one whose top is above the line. The last one often cannot rise that far, the page ends first: it is
 * reached as soon as its bottom is in the window.
 */
export function elertSzakaszok(helyek: readonly { top: number; bottom: number }[], ablak: number): number {
  let n = 0
  helyek.forEach(({ top, bottom }, i) => {
    if (top < ablak * VONAL || (i === helyek.length - 1 && bottom <= ablak + 1)) n = i + 1
  })
  return n
}

/**
 * How far the visitor gets on a long page: one event per section (`data-szakasz`, under `<main data-oldal>`), once per page view, named "weboldal/munkak" ("en/weboldal/munkak" on the English page).
 * A depth, not a reading: whoever jumps to a section has reached the ones above it too, so the counts only fall down the page and the fall is where visitors leave
 * (docs/latogatottsag-olvasasa.md). The page view itself is the first step, so nothing is sent for it. Plain event names, no event data: Umami bills each property as one more event.
 * Returns the function that sends the depth so far at once.
 */
export function szakaszKovetes(doc: Document, win: Window & { umami?: { track?: (nev: string) => unknown } }, szkript: HTMLScriptElement | null = null): () => void {
  const oldal = doc.querySelector('main[data-oldal]')?.getAttribute('data-oldal')
  const szakaszok = [...doc.querySelectorAll('main [data-szakasz]')]
  if (!oldal || !szakaszok.length) return () => {}
  const elotag = `${doc.documentElement.lang === 'en' ? 'en/' : ''}${oldal}/`
  let elert = 0
  let kuldve = 0
  let idozito = 0
  // A tab opened in the background and closed unseen has reached nothing.
  let latott = doc.visibilityState === 'visible'
  // Umami's funnels go by time, so the order counts: the page view first (Umami sends it when the document is complete), then the sections one after the other, each when the one before it has
  // arrived. `azonnal`: all at once, where there is no time to wait. Without Umami nothing is marked as sent.
  const kuld = (azonnal: boolean) => {
    try {
      if (!latott) return
      elert = Math.max(elert, elertSzakaszok(szakaszok.map((e) => e.getBoundingClientRect()), win.innerHeight))
      if (doc.readyState !== 'complete' || !win.umami?.track) return
      while (kuldve < elert) {
        const valasz = win.umami.track(elotag + szakaszok[kuldve++]!.getAttribute('data-szakasz'))
        if (!azonnal && valasz instanceof Promise) return void valasz.then(() => kuld(false), () => kuld(false))
      }
    } catch {
      /* a measuring failure must never reach the visitor */
    }
  }
  const most = () => kuld(true)
  const idozit = () => {
    if (idozito || kuldve === szakaszok.length) return
    idozito = win.setTimeout(() => {
      idozito = 0
      if (doc.visibilityState === 'visible') kuld(false)
    }, MINTA_MS)
  }
  win.addEventListener('scroll', idozit, { passive: true })
  win.addEventListener('load', idozit)
  szkript?.addEventListener('load', idozit)
  // Leaving, or switching to another tab or app: the last position is sent at once (Umami's request outlives the page).
  win.addEventListener('pagehide', most)
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState !== 'visible') return most()
    latott = true
    idozit()
  })
  idozit()
  return most
}

export function meresIndit(): void {
  const [nav, win] = [navigator as Jelzesek, window as unknown as Jelzesek]
  const szkript = mereshezBetolt(ANALITIKA, location.hostname, document, nav, win)
  esemenyKovetes(document, window, kikapcsolt(nav, win) ? undefined : szakaszKovetes(document, window, szkript))
}
