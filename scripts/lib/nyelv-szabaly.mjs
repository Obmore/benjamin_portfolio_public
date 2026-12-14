// The rules of check-nyelv.mjs, kept apart so that they can be unit-tested with fixed strings (scripts/nyelv-szabaly.test.mjs): what a page says about its language, which words of a page
// read as Hungarian, and how two pages of one pair line up. They read built HTML and built JS as text; nothing here touches the disk.

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#39;': "'", '&nbsp;': ' ' }
export const dekodol = (s) => s.replace(/&(?:amp|lt|gt|quot|#x27|#39|nbsp);/g, (m) => ENTITIES[m]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))

function attrs(tag) {
  const out = {}
  for (const m of tag.matchAll(/([a-zA-Z_:][\w:.-]*)=(?:"([^"]*)"|'([^']*)')/g)) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? ''
  return out
}

function inLanguageErtekek(csomopont, ki = []) {
  if (Array.isArray(csomopont)) for (const x of csomopont) inLanguageErtekek(x, ki)
  else if (csomopont && typeof csomopont === 'object') {
    for (const [k, v] of Object.entries(csomopont)) {
      if (k === 'inLanguage' && typeof v === 'string') ki.push(v)
      else inLanguageErtekek(v, ki)
    }
  }
  return ki
}

/** What the head of a built page says about the page's language: the `lang` of <html>, canonical, hreflang alternates, Open Graph locale and picture, and every `inLanguage` of the structured data. */
export function fejAdatok(html) {
  const fej = html.slice(0, html.search(/<body\b/i) < 0 ? html.length : html.search(/<body\b/i))
  const linkek = [...fej.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0]))
  const metak = [...fej.matchAll(/<meta\b[^>]*>/gi)].map((m) => attrs(m[0]))
  const meta = (kulcs) => metak.filter((a) => a.property === kulcs || a.name === kulcs).map((a) => a.content)
  const ld = []
  for (const m of fej.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      inLanguageErtekek(JSON.parse(m[1]), ld)
    } catch {
      ld.push('(unreadable structured data)')
    }
  }
  return {
    lang: /<html\b[^>]*\blang="([^"]*)"/i.exec(html)?.[1] ?? null,
    canonical: linkek.filter((a) => (a.rel ?? '').toLowerCase() === 'canonical').map((a) => a.href),
    alternates: linkek.filter((a) => (a.rel ?? '').toLowerCase() === 'alternate' && a.hreflang).map((a) => ({ hreflang: a.hreflang, href: a.href })),
    ogUrl: meta('og:url'),
    ogLocale: meta('og:locale'),
    ogLocaleAlt: meta('og:locale:alternate'),
    ogImage: meta('og:image'),
    inLanguage: ld,
  }
}

/**
 * The problems of one page's language head: `nyelv` is the page's language, `ut` its address, `par` = { hu, en } the addresses of the pair (null when the other language's page is not built),
 * `kep` the Open Graph picture the page must name. `statikus`: a hand-written legal page (the imprint), whose head has the canonical and the hreflang trio (hu, en, x-default) and no Open Graph.
 */
export function fejHibak(html, { nyelv, ut, par, site, kep, statikus = false }) {
  const h = fejAdatok(html)
  const hibak = []
  const masik = nyelv === 'hu' ? 'en' : 'hu'
  const sajat = `${site}${ut}`
  if (h.lang !== nyelv) hibak.push(`<html lang> is ${JSON.stringify(h.lang)}, expected ${JSON.stringify(nyelv)}`)
  if (h.canonical.length !== 1 || h.canonical[0] !== sajat) hibak.push(`canonical must be exactly ${sajat}, found ${JSON.stringify(h.canonical)}`)
  const locale = { hu: 'hu_HU', en: 'en_GB' }
  if (!statikus) {
    if (h.ogUrl.length !== 1 || h.ogUrl[0] !== sajat) hibak.push(`og:url must be exactly ${sajat}, found ${JSON.stringify(h.ogUrl)}`)
    if (h.ogLocale.length !== 1 || h.ogLocale[0] !== locale[nyelv]) hibak.push(`og:locale must be ${locale[nyelv]}, found ${JSON.stringify(h.ogLocale)}`)
  }
  if (par) {
    if (!statikus && (h.ogLocaleAlt.length !== 1 || h.ogLocaleAlt[0] !== locale[masik])) hibak.push(`og:locale:alternate must be ${locale[masik]}, found ${JSON.stringify(h.ogLocaleAlt)}`)
    const vart = [
      { hreflang: 'hu', href: `${site}${par.hu}` },
      { hreflang: 'en', href: `${site}${par.en}` },
      { hreflang: 'x-default', href: `${site}${par.hu}` },
    ]
    if (JSON.stringify(h.alternates) !== JSON.stringify(vart)) hibak.push(`hreflang alternates must be ${JSON.stringify(vart)}, found ${JSON.stringify(h.alternates)}`)
  } else {
    if (h.alternates.some((a) => a.hreflang === masik)) hibak.push(`links an ${masik} alternate although the other language's page is not part of this build`)
    if (h.ogLocaleAlt.length > 0) hibak.push('og:locale:alternate although the other language has no page for it')
  }
  if (kep && (h.ogImage.length !== 1 || h.ogImage[0] !== `${site}${kep}`)) hibak.push(`og:image must be ${site}${kep}, found ${JSON.stringify(h.ogImage)}`)
  for (const l of h.inLanguage) if (l !== nyelv) hibak.push(`structured data says inLanguage ${JSON.stringify(l)}, expected ${JSON.stringify(nyelv)}`)
  return hibak
}

// ---- Hungarian words in English text -----------------------------------------------------------------------------------------------------------------------------------------------

const MAGYAR_SZO = /[\p{L}]*[áéíóöőúüűÁÉÍÓÖŐÚÜŰ][\p{L}]*/gu

/**
 * The words of an English page that may carry Hungarian letters, each with its reason. A word is allowed only if it is a name or a quotation: a new one means someone decides it is, here, in review.
 * Whole elements marked lang="hu" are not read at all (the legal name, the Hungarian legal pages' titles, the demo screens): the page says in markup that they are Hungarian.
 */
export const ENGEDELYEZETT_SZAVAK = new Map([
  ['Benjámin', "the owner's first name (his name is the site's name)"],
  ['Sárhida', "the seat's town (the imprint's address)"],
  ['Lélek', 'the client work "Lélek & Nyelv" (a client brand name)'],
  ['Cianotípia', 'the name of one of the three palettes (a proper name in the theme menu)'],
  ['Gépgyár', 'the made-up manufacturer of the demo manual ("Minta Gépgyár"): a name inside a demo'],
  ['tér', 'quoted Hungarian headline of the Lélek & Nyelv site in an image description, translated beside it ("Biztos tér. Bátrabb hang.")'],
  ['Bátrabb', 'the same quotation'],
])

/** The visible and spoken text of a built page: the markup without scripts, styles and comments, elements marked lang="hu" left out, plus the attribute texts that are read out or shown (alt, title, aria-label, content of meta tags). The structured data is data, not text a visitor reads: it carries the legal name "egyéni vállalkozó" on purpose. */
export function olvashatoSzoveg(html) {
  let h = html.replace(/<!--[\s\S]*?-->/g, ' ')
  h = h.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
  // an element marked lang="hu" (a, span, bdi, em, strong, q, cite, p, li, h1-h6, dd, dt, td, th, div) is Hungarian on purpose: drop it with its content (the same tag does not nest in these places)
  h = h.replace(/<([a-z][a-z0-9]*)\b[^>]*\blang="hu"[^>]*>[\s\S]*?<\/\1>/gi, ' ')
  const attr = [...h.matchAll(/\b(?:alt|title|aria-label|content|placeholder)="([^"]*)"/gi)].map((m) => m[1])
  const szoveg = h.replace(/<[^>]+>/g, ' ')
  return dekodol([szoveg, ...attr].join('\n'))
}

/** The Hungarian-looking words (letters á é í ó ö ő ú ü ű) of a text that are not in the allowed list, with how many times each stands. */
export function magyarSzavak(szoveg, engedelyezett = ENGEDELYEZETT_SZAVAK) {
  const db = new Map()
  for (const szo of szoveg.match(MAGYAR_SZO) ?? []) if (!engedelyezett.has(szo)) db.set(szo, (db.get(szo) ?? 0) + 1)
  return db
}

// ---- Hungarian strings in English scripts --------------------------------------------------------------------------------------------------------------------------------------------

/** The allowed Hungarian string literals of the English pass's scripts, each with its reason (matched against the whole literal). Anything else with Hungarian letters fails the check. */
export const JS_ENGEDELY = [
  { re: /^Ott Benjámin egyéni vállalkozó$/, miert: 'the legal name is Hungarian by law ("egyéni vállalkozó"); the English imprint gives it with lang="hu"' },
  {
    re: /^(?:Orsóhőmérséklet|Műszakváltás: délután, 14:00–22:00\. A műszakjelentés újraindult\.)$/,
    miert: 'dead data: the Hungarian sample record that src/content/en/mintak.ts is built from (the English twin overrides both strings, but the Hungarian object stays whole in the bundle)',
  },
  {
    re: /^(?:QR-kódos gépkönyv|Lapszabászati megrendelőlap|Gépadatok egy helyen|Bemutató|Ügyfélmunka|Hiányzó alt szöveg: \$\{[^}]*\})$/,
    miert: 'dead data: the Hungarian works list that src/content/en/munkak.ts is built from (the twin maps the names and kinds to English; the error message is the Hungarian module\'s own)',
  },
  {
    re: /^(?:Mérőműszer|Színpad|Áramlás|Mérés|Minőség: (?:auto|rögzítve)|Mélységélesség|Fénycsóva|Több részecske|Rács|Tükör|Háttérfény|Nézet|Útvonal szerint|Hatás|Réteg|Betöltő|A világ|Mérés fut…|nézet így(?:, két jelenet)?|Honlap szórás|Kapcsolat újragépelés|nyitókép|\+ (?:mélységélesség|fénycsóva|több részecske|rács|tükör))$|^GPU: |^ \(a képkockaszám korlátozott, nem a GPU\)$|^\} · |· (?:skála|mélység) /,
    miert: "the GPU diagnostics HUD (src/vilag/hud.ts) is the owner's developer tool, opened by hand; it stays Hungarian",
  },
]

/** The string literals of built JS that carry Hungarian letters in a word the allowed list does not cover (the literal text, shortened). */
export function jsMagyarLiteralok(js, engedely = JS_ENGEDELY, szavak = ENGEDELYEZETT_SZAVAK) {
  const ki = []
  for (const m of js.matchAll(/(["'`])((?:\\.|(?!\1)[^\\\n])*)\1/g)) {
    const lit = m[2]
    if (magyarSzavak(lit, szavak).size === 0) continue
    if (engedely.some((e) => e.re.test(lit))) continue
    ki.push(lit.length > 120 ? `${lit.slice(0, 117)}…` : lit)
  }
  return ki
}

// ---- Two pages of one pair ----------------------------------------------------------------------------------------------------------------------------------------------------

/** An entry of a page that exists in the Hungarian build only (a link to a Hungarian-only page, or the sheet that offers it): an `li`, a `p` or an `article` marked `data-csak-hu`. */
const HU_CSAK = /<(li|p|article)\b[^>]*\bdata-csak-hu\b[^>]*>[\s\S]*?<\/\1>/g

/** The entries marked `data-csak-hu` in a page: an English page must have none (the marker belongs to links that exist in the Hungarian build only). */
export function huCsakElemek(html) {
  return [...html.matchAll(HU_CSAK)].map((m) => m[0])
}

/** The tag sequence of a page's body, each tag with its id when it has one, without the language pair (div.nyelv), without <span>s and without the `data-csak-hu` entries: the markup that has to line up between the languages. */
export function vazSorozat(html) {
  let h = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '')
  const i = h.search(/<body\b/i)
  h = i < 0 ? h : h.slice(i)
  h = h.replace(/<div class="nyelv"[\s\S]*?<\/div>/g, '')
  h = h.replace(HU_CSAK, '')
  return [...h.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)]
    .filter((m) => m[1].toLowerCase() !== 'span')
    .map((m) => {
      const id = /\bid="([^"]*)"/.exec(m[2])?.[1]
      return m[1].toLowerCase() + (id ? `#${id}` : '')
    })
}

/** The first place where two tag sequences differ (null when they are equal), for the message. */
export function elsoElteres(a, b) {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return { index: i, hu: a.slice(i, i + 4).join(' '), en: b.slice(i, i + 4).join(' ') }
  return a.length === b.length ? null : { index: n, hu: a.slice(n, n + 4).join(' ') || '(end)', en: b.slice(n, n + 4).join(' ') || '(end)' }
}

/** Every amount of money on an English page: "HUF 149,000" gives 149000 (the English page names the currency before the number, thousands joined by commas, and never "Ft" or a euro sign). */
export function angolOsszegek(html) {
  const szoveg = dekodol(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/[\u00a0\u202f\u2009]/g, ' ')
  return [...szoveg.matchAll(/\bHUF ?(\d{1,3}(?:,\d{3})*|\d+)\b/g)].map((m) => Number(m[1].replaceAll(',', '')))
}

/** Problems of the currency on an English page: a Hungarian "Ft" amount, a euro sign or "EUR" (prices are in forints only, the owner's decision of 2026-12-08). */
export function penzHibak(html) {
  const szoveg = dekodol(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/[\u00a0\u202f\u2009]/g, ' ')
  const hibak = []
  if (/\d\s?Ft\b/.test(szoveg)) hibak.push('an amount in "Ft" (the English page writes "HUF 149,000")')
  if (/[€]|\bEUR\b|\beuros?\b/i.test(szoveg)) hibak.push('a euro price or sign (prices are in forints only)')
  return hibak
}

/** The counts of each value in a list of amounts, as { value: count }. */
export function osszegDarabok(lista) {
  const ki = {}
  for (const v of lista) ki[v] = (ki[v] ?? 0) + 1
  return ki
}
