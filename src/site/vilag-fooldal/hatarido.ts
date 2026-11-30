// The download deadline of the world home page (stage 6). Before it, a world file that was accepted and then never answered (a stuck connection, a proxy that holds the request) left the page
// in the world layout with no world: nothing timed the download out. Now the controller (vilag-fooldal.ts) gives up after this many milliseconds and the page becomes the plain page.
// It covers the download and the evaluation of the world script only, not the world's own start (megnyit compiles shaders, which a slow GPU may take long over, and that is not a stall).
// Sizing: the world JS is about 50 KB gzip (scripts/check-hardening.mjs), about 1.4 s on the slow-3g model; 2G does not start the world at all (src/vilag/kapu.ts LASSU_KAPCSOLAT).
// 20 s is generous for a real slow line and short enough that a visitor on a stuck one is not left waiting; e2e/hardening-halozat.spec.ts test 6 holds it under 45 s.
export const LETOLTES_HATARIDO_MS = 20_000

/** The deadline in force: the CI hook may shorten it (window.__vilagProba.letoltesHatarido), so a test does not wait the full 20 s; anything that is not a positive finite number is ignored. */
export function letoltesHatarido(proba: { letoltesHatarido?: number } | undefined): number {
  const h = proba?.letoltesHatarido
  return typeof h === 'number' && Number.isFinite(h) && h > 0 ? h : LETOLTES_HATARIDO_MS
}
