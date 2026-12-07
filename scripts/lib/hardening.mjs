// Pure helpers of the stage 6 hardening check (scripts/check-hardening.mjs). They take plain numbers and strings, so the node tests (scripts/hardening.test.mjs) can feed them synthetic input.

/**
 * Network models used to ESTIMATE a transfer time from a byte count. They are this repository's own round numbers for a regression guard, not measurements of any real network:
 * the real check on a throttled connection is the Playwright spec e2e/hardening-halozat.spec.ts and the manual list in docs/hardening-kezi-lista.md.
 * kbps = kilobits per second of download, rttMs = round-trip time in milliseconds.
 */
export const HALOZAT_PROFILOK = {
  '2g': { kbps: 280, rttMs: 800 },
  'slow-3g': { kbps: 400, rttMs: 400 },
  'fast-3g': { kbps: 1600, rttMs: 150 },
  '4g': { kbps: 9000, rttMs: 70 },
}

/**
 * Estimated seconds to fetch `bytes` over `requests` requests that are made one after another in `rounds` dependent rounds (HTML first, then its scripts and styles in parallel, ...).
 * It is a simple model: every round costs one RTT, and all bytes share one pipe. Deliberately rough.
 */
export function becsultIdo(bytes, { kbps, rttMs }, rounds = 2) {
  if (!Number.isFinite(bytes) || bytes < 0) throw new RangeError(`bytes must be a non-negative number, got ${bytes}`)
  if (!(kbps > 0) || !(rttMs >= 0)) throw new RangeError('profile needs kbps > 0 and rttMs >= 0')
  const bits = bytes * 8
  return rounds * (rttMs / 1000) + bits / (kbps * 1000)
}

/** One row of the result table: a measured value against its limit; `limit === null` means "report only". */
export function sor(nev, ertek, limit, egyseg) {
  return { nev, ertek, limit, egyseg, ok: limit === null || ertek <= limit }
}

/** Rows that failed. */
export function hibak(sorok) {
  return sorok.filter((s) => !s.ok)
}

/** Formats a value for the table by its unit ('B' as KB with two decimals, 's' with two decimals, anything else as is). Two decimals for seconds: with one, 5.53 s against a 5.5 s mark printed "5.5 s | 5.5 s" and hid the overrun. */
export function formaz(ertek, egyseg) {
  if (egyseg === 'B') return `${(ertek / 1024).toFixed(2)} KB (${ertek} B)`
  if (egyseg === 's') return `${ertek.toFixed(2)} s`
  return String(ertek)
}

/**
 * The files of the first load of a page that must NOT include the world: any URL of the first-load set under `/vilag/` is a finding (the home page's entry fetches the world by URL
 * only after the gate and the click or the warm-up rule, never as a tag).
 */
export function vilagAzElsoBetoltesben(urlek) {
  return urlek.filter((u) => /(^|\/)vilag\//.test(u.split('?')[0].split('#')[0]))
}

/** Does the built entry script mention the connection rules (saveData, effectiveType)? A cheap guard that the slow-connection rule did not get lost in a refactor. */
export function halozatiSzabalyBent(jsSzoveg) {
  return { saveData: /saveData/.test(jsSzoveg), effectiveType: /effectiveType/.test(jsSzoveg) }
}
