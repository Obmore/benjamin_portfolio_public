// The page script of the /weboldal/ part page (src/site/asztal/Reszek.tsx). The page is complete without it; it only appends the analytics on the production host
// (src/site/meres-futtat.ts) as a standalone module: `?worker&url&weboldal` bundles it on its own for this entry, so no chunk is shared with another page (scripts/lib/modul-szkriptek.mjs).
// Each part page has its own copy of these lines for the same reason: an imported helper would be a chunk shared by the pages.
import meresUrl from '../meres-futtat.ts?worker&url&weboldal'
import eletUrl from '../elet-futtat.ts?worker&url&weboldal'
import mozdulatUrl from '../mozdulat-futtat.ts?worker&url&weboldal'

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
