// The page script of the /weboldal/ part page (src/site/asztal/Reszek.tsx). The page is complete without it; it only appends the analytics on the production host
// (src/site/meres-futtat.ts) as a standalone module: `?worker&url&weboldal` bundles it on its own for this entry, so no chunk is shared with another page (scripts/lib/modul-szkriptek.mjs).
// Each part page has its own copy of these lines for the same reason: an imported helper would be a chunk shared by the pages.
import meresUrl from '../meres-futtat.ts?worker&url&weboldal'
import eletUrl from '../elet-futtat.ts?worker&url&weboldal'
import mozdulatUrl from '../mozdulat-futtat.ts?worker&url&weboldal'
import masolasUrl from '../masolas-futtat.ts?worker&url&weboldal'
import adatlapUrl from '../adatlap-futtat.ts?worker&url&weboldal'

try {
  // On a local host only where the page has click events to report (meres.ts sends nothing off the production host): the same rule as /cra-elozures/.
  if (document.querySelector('[data-esemeny]') || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
    const s = document.createElement('script')
    s.type = 'module'
    s.src = meresUrl
    document.head.append(s)
  }
} catch {
  /* no analytics: the page works the same */
}

// The life of the flat pictures (src/site/elet-futtat.ts, DESIGN.md section 4): the drawing's packet and dust where the SVG shows (home), the still's particle formation (a part page). A standalone script of its own.
try {
  const e = document.createElement('script')
  e.type = 'module'
  e.src = eletUrl
  document.head.append(e)
} catch {
  /* no life: the picture is the same without it */
}

// The small one-shot motions of the sheets (src/site/mozdulat-futtat.ts, DESIGN.md section 3c): the price drum, the pen lines, the frame's zone marks. A standalone script of its own.
try {
  const m = document.createElement('script')
  m.type = 'module'
  m.src = mozdulatUrl
  document.head.append(m)
} catch {
  /* no motions: the page is the same without them */
}

// The copy button beside the mail address (src/site/masolas-futtat.ts). A standalone script of its own.
try {
  const c = document.createElement('script')
  c.type = 'module'
  c.src = masolasUrl
  document.head.append(c)
} catch {
  /* no copy button's work: the address can still be selected */
}

// The site's own data sheet under "Ez a honlap" (src/site/adatlap-futtat.ts). A standalone script of its own.
try {
  const a = document.createElement('script')
  a.type = 'module'
  a.src = adatlapUrl
  document.head.append(a)
} catch {
  /* no data sheet: it stays hidden */
}

// The jumps under the title (Reszek.tsx: to the offers on a phone, and from the lead to the custom work): straight there with no # in the address (DESIGN.md, section 2).
// The target (the heading, or the offer's sheet) takes the focus, so the keyboard and a screen reader go on from it.
// A click that asks for a new tab, and a page without script, keep the plain in-page link.
for (const ugras of document.querySelectorAll<HTMLAnchorElement>('[data-ugras]'))
  ugras.addEventListener('click', (k) => {
    const cel = document.getElementById(ugras.hash.slice(1))
    if (!cel || k.ctrlKey || k.metaKey || k.shiftKey || k.altKey) return
    k.preventDefault()
    cel.tabIndex = -1
    cel.focus({ preventScroll: true })
    cel.scrollIntoView()
  })
