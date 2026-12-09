// The page script of /cra-elozures/. Like src/site/megrendeles.ts it imports no shared module: the theme key and the shared-link re-align (keret.ts) and the analytics are each a standalone script,
// a `?worker&url` file that Vite bundles on its own and this entry appends at once. The `&cra` query gives this page its own bundle of each file, so that no chunk is shared with another entry
// (the pages' script lists are fixed: scripts/lib/modul-szkriptek.mjs). There is no world behind this page and no contact field, so those two scripts are not loaded.
import keretUrl from './keret.ts?worker&url&cra'
import meresUrl from './meres-futtat.ts?worker&url&cra'

function onalloModul(url: string) {
  const s = document.createElement('script')
  s.type = 'module' // the dev server serves it with ES imports; the built file is a self-contained IIFE that also runs as a module
  s.src = url
  document.head.append(s)
}

// Two appends, each on its own: one that throws must not keep the other from starting. The analytics condition is the twin of megrendeles.ts (the same selector, the same host test).
try {
  onalloModul(keretUrl)
} catch {
  /* the page stays as the server rendered it: the system theme, no key */
}
try {
  if (document.querySelector('[data-esemeny]') || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) onalloModul(meresUrl)
} catch {
  /* no analytics */
}
