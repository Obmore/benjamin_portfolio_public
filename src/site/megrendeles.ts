// The page script of /megrendeles/. It imports no shared module: the theme key and shared-link re-align (keret.ts, the legal pages' entry), the contact end and the analytics are each
// a standalone script, the way main.ts loads its own: a `?worker&url` file that Vite bundles on its own, appended here at once (the files must not rely on worker globals). The extra `&megr`
// query gives this page its own bundle of each file: without it Vite would share the module between this entry and main.ts or the legal pages' entry as a chunk with a script tag in every
// page that uses it, and the other pages' script lists are fixed.
import keretUrl from './keret.ts?worker&url&megr'
import masoloUrl from './elemek/masolo-futtat.ts?worker&url&megr'
import meresUrl from './meres-futtat.ts?worker&url&megr'
import mikroUrl from './elemek/mikro-futtat.ts?worker&url&megr'
import vilagUrl from './vilag-aloldal-futtat.ts?worker&url&megr'

function onalloModul(url: string, hiba?: () => void) {
  const s = document.createElement('script')
  if (hiba) s.addEventListener('error', hiba)
  s.type = 'module' // the dev server serves it with ES imports; the built file is a self-contained IIFE that also runs as a module
  s.src = url
  document.head.append(s)
}

// Five appends, each on its own: one that throws must not keep the others from starting. The conditions are twins of main.ts (onalloModul, cimmezoBetoltes, meresBetoltes, mikroBetoltes):
// change them there and here together (the same selectors, the same host test).
try {
  onalloModul(keretUrl)
} catch {
  /* the page stays as the server rendered it: the system theme, no key */
}
try {
  if (document.querySelector('[data-cimmezo]')) onalloModul(masoloUrl)
} catch {
  /* the field with the address and both links stay as rendered */
}
try {
  if (document.querySelector('[data-esemeny]') || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) onalloModul(meresUrl)
} catch {
  /* no analytics */
}
try {
  if (document.querySelector('[data-porog]')) onalloModul(mikroUrl)
} catch {
  /* the prices stay still */
}
// The live world behind the page (owner pick 2026-12-08, concept B "Olvasó út"): only when the head script (megrendeles/index.html) chose the world's layout. If the append throws or the
// world's script does not arrive (blocked, missing, the network gone), the layout comes off and the page is the still page: the controller's own download deadline only runs once its
// script does.
const vilagLe = () => document.documentElement.classList.remove('al-vilag-var')
try {
  if (document.documentElement.classList.contains('al-vilag-var')) onalloModul(vilagUrl, vilagLe)
} catch {
  vilagLe()
}
