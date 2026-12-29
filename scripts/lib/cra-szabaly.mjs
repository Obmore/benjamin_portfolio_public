// The wording rules of the CRA pre-screening page (/cra-elozures/), kept apart so that they can be unit-tested with fixed strings (scripts/cra-szabaly.test.mjs); scripts/check-cra-elozures.mjs
// applies them to the built page. The page names the service "CRA-előszűrés" and promises no conformity, no certification and no legal advice, so some words must not appear on it at all, and two
// may appear only when negated.

/** Expressions that must not appear on the page, each with what it would claim. */
export const TILTOTT = [
  [/\baudit/i, '"audit"'],
  [/CRA[-‑\s]*kész/i, '"CRA-kész"'],
  [/CRA[-‑\s]*megfelelő/i, '"CRA-megfelelő"'],
  [/megfelelőségi\s+felmérés/i, '"megfelelőségi felmérés"'],
  [/tanúsított/i, '"tanúsított"'],
  [/forgalomban\s+lévő/i, 'a claim about products already on the market'],
  [/kedvező|olcsó|piaci\s+(?:ár|átlag)/i, 'a price comparison or a favourable-price claim'],
  [/előleg|fizetési\s+(?:határidő|ütem)|átutal/i, 'a payment term (the written offer states those, not the page)'],
]

/**
 * The one payment sentence the page may carry (the text PR of 2026-12-22; the owner's decision of 2026-12-09: this package has no advance and one invoice after the second part): the terms' general
 * 50% rule reads as if it applied here. Only this exact sentence; any other mention of an advance is still a problem.
 */
export const ENGEDETT_MONDAT = 'Előleget nem kérek, a számlát a második rész átadása után küldöm.'

/** Words that may appear only negated ("nem tanúsítás"): the service is neither a certification nor a conformity assessment. */
export const CSAK_TAGADVA = ['tanúsítás', 'megfelelőségértékelés']

const ENTITIES = { nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', apos: "'", shy: '' }
const dekodol = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)

/** What a visitor reads or hears on a built page: the markup without scripts, styles and comments, plus the texts of alt, title, aria-label and content attributes; spaces joined into single plain spaces. */
export function latszoSzoveg(html) {
  const h = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
  const attr = [...h.matchAll(/\b(?:alt|title|aria-label|content)="([^"]*)"/gi)].map((m) => m[1])
  return dekodol([h.replace(/<[^>]+>/g, ' '), ...attr].join('\n')).replace(/[\s ]+/g, ' ')
}

/** The problems of a page's text: a forbidden expression, and a "tanúsítás" or "megfelelőségértékelés" that is not directly preceded by "nem". */
export function szoveghibak(szoveg) {
  const hibak = []
  const maradek = szoveg.replace(ENGEDETT_MONDAT, '')
  for (const [re, mit] of TILTOTT) {
    const m = re.exec(maradek)
    if (m) hibak.push(`the text carries ${mit}: ${JSON.stringify(m[0])}`)
  }
  for (const szo of CSAK_TAGADVA) {
    for (const m of szoveg.matchAll(new RegExp(szo, 'gi'))) {
      if (szoveg.slice(Math.max(0, m.index - 4), m.index).toLowerCase() !== 'nem ') hibak.push(`"${szo}" may stand only negated ("nem ${szo}"), found: ${JSON.stringify(szoveg.slice(Math.max(0, m.index - 20), m.index + szo.length + 10))}`)
    }
  }
  return hibak
}
