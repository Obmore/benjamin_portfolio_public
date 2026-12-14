// The page script of the /kapcsolat/ part page (src/site/asztal/Reszek.tsx). The page is complete without it; it only appends the analytics on the production host
// (src/site/meres-futtat.ts) as a standalone module: `?worker&url&kapcsolat` bundles it on its own for this entry, so no chunk is shared with another page (scripts/lib/modul-szkriptek.mjs).
// Each part page has its own copy of these lines for the same reason: an imported helper would be a chunk shared by the pages.
import meresUrl from '../meres-futtat.ts?worker&url&kapcsolat'

try {
  if (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
    const s = document.createElement('script')
    s.type = 'module'
    s.src = meresUrl
    document.head.append(s)
  }
} catch {
  /* no analytics: the page works the same */
}
