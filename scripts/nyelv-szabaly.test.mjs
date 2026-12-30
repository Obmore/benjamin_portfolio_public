import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ENGEDELYEZETT_SZAVAK,
  angolOsszegek,
  elsoElteres,
  fejAdatok,
  fejHibak,
  huCsakElemek,
  jsMagyarLiteralok,
  magyarSzavak,
  olvashatoSzoveg,
  osszegDarabok,
  penzHibak,
  vazSorozat,
} from './lib/nyelv-szabaly.mjs'

const SITE = 'https://ev.ottbenjamin.hu'
const par = { hu: '/munkaim/', en: '/en/works/' }

const oldal = (nyelv, ut, fel = {}) => {
  const masik = nyelv === 'hu' ? 'en' : 'hu'
  const locale = { hu: 'hu_HU', en: 'en_GB' }
  return `<!doctype html><html lang="${fel.lang ?? nyelv}"><head>
<link rel="canonical" href="${fel.canonical ?? SITE + ut}" />
<link rel="alternate" hreflang="hu" href="${SITE}${par.hu}" />
<link rel="alternate" hreflang="en" href="${SITE}${par.en}" />
${fel.xDefault === false ? '' : `<link rel="alternate" hreflang="x-default" href="${SITE}${par.hu}" />`}
<meta property="og:locale" content="${locale[nyelv]}" />
<meta property="og:locale:alternate" content="${locale[masik]}" />
<meta property="og:url" content="${SITE}${ut}" />
<meta property="og:image" content="${SITE}${fel.kep ?? (nyelv === 'hu' ? '/og.png' : '/og-en.png')}" />
<script type="application/ld+json">${JSON.stringify({ '@graph': [{ '@type': 'WebSite', inLanguage: fel.inLanguage ?? nyelv }] })}</script>
</head><body></body></html>`
}

test('a Hungarian and an English page that say their language right have no head problem', () => {
  assert.deepEqual(fejHibak(oldal('hu', par.hu), { nyelv: 'hu', ut: par.hu, par, site: SITE, kep: '/og.png' }), [])
  assert.deepEqual(fejHibak(oldal('en', par.en), { nyelv: 'en', ut: par.en, par, site: SITE, kep: '/og-en.png' }), [])
})

test('a wrong lang, canonical, picture, inLanguage or a missing x-default is found', () => {
  const h = (html, opts) => fejHibak(html, { nyelv: 'en', ut: par.en, par, site: SITE, kep: '/og-en.png', ...opts })
  assert.equal(h(oldal('en', par.en, { lang: 'hu' })).length, 1)
  assert.equal(h(oldal('en', par.en, { canonical: SITE + par.hu })).length, 1)
  assert.equal(h(oldal('en', par.en, { kep: '/og.png' })).length, 1)
  assert.equal(h(oldal('en', par.en, { inLanguage: 'hu' })).length, 1)
  assert.equal(h(oldal('en', par.en, { xDefault: false })).length, 1)
})

test('a page whose other language is not built must not link an alternate for it', () => {
  const egyedul = fejHibak(oldal('hu', par.hu).replace(/<link rel="alternate"[^>]*>\n?/g, '').replace(/<meta property="og:locale:alternate"[^>]*>\n?/, ''), { nyelv: 'hu', ut: par.hu, par: null, site: SITE, kep: '/og.png' })
  assert.deepEqual(egyedul, [])
  assert.ok(fejHibak(oldal('hu', par.hu), { nyelv: 'hu', ut: par.hu, par: null, site: SITE, kep: '/og.png' }).length > 0)
})

test('a hand-written legal page needs the canonical and the hreflang trio, and no Open Graph', () => {
  const parok = { hu: '/impresszum/', en: '/en/imprint/' }
  const html = `<html lang="en"><head><link rel="canonical" href="${SITE}/en/imprint/" /><link rel="alternate" hreflang="hu" href="${SITE}/impresszum/" /><link rel="alternate" hreflang="en" href="${SITE}/en/imprint/" /><link rel="alternate" hreflang="x-default" href="${SITE}/impresszum/" /></head><body></body></html>`
  const opts = { nyelv: 'en', ut: '/en/imprint/', par: parok, site: SITE, statikus: true }
  assert.deepEqual(fejHibak(html, opts), [])
  assert.ok(fejHibak(html.replace(/<link rel="alternate" hreflang="x-default"[^>]*>/, ''), opts).some((h) => h.includes('x-default')))
  assert.ok(fejHibak(html, { ...opts, statikus: false }).length > 0)
})

test('fejAdatok reads inLanguage anywhere in the structured data and survives broken JSON', () => {
  assert.deepEqual(fejAdatok('<html lang="hu"><head><script type="application/ld+json">{"a":[{"inLanguage":"hu"},{"b":{"inLanguage":"en"}}]}</script></head></html>').inLanguage, ['hu', 'en'])
  assert.deepEqual(fejAdatok('<html lang="hu"><head><script type="application/ld+json">{oops</script></head></html>').inLanguage, ['(unreadable structured data)'])
})

test('Hungarian words are found, names and quotations in the allowed list are not', () => {
  assert.deepEqual([...magyarSzavak('Custom websites for your shop')], [])
  assert.deepEqual([...magyarSzavak('Ott Benjámin, Sárhida, Lélek & Nyelv, Cianotípia')], [])
  assert.deepEqual([...magyarSzavak('Sample data: műszak, műszak and árajánlat')], [['műszak', 2], ['árajánlat', 1]])
  for (const [szo, miert] of ENGEDELYEZETT_SZAVAK) assert.ok(miert.length > 10, `${szo} needs a reason`)
})

test('the readable text leaves out scripts, styles, comments and elements marked lang="hu", and reads attributes', () => {
  const html = '<style>.a{}</style><script>var x = "árvíz"</script><!-- megjegyzés --><p>The name is <span lang="hu">Ott Benjámin egyéni vállalkozó</span> by law.</p><img alt="A short description" /><a href="/aszf/" lang="hu" hreflang="hu">Általános szerződési feltételek</a><button aria-label="Close">x</button>'
  const szoveg = olvashatoSzoveg(html)
  assert.deepEqual([...magyarSzavak(szoveg)], [])
  assert.match(szoveg, /A short description/)
  assert.match(szoveg, /Close/)
  assert.deepEqual([...magyarSzavak(olvashatoSzoveg('<p>This is árvíz</p><meta name="description" content="fűrész" />'))], [['árvíz', 1], ['fűrész', 1]])
})

test('structured data is not read as text: the legal name stays Hungarian there', () => {
  const html = '<script type="application/ld+json">{"name":"Ott Benjámin egyéni vállalkozó"}</script><p>Hello</p>'
  assert.deepEqual([...magyarSzavak(olvashatoSzoveg(html))], [])
})

test('Hungarian string literals in a script are found unless the allowed list covers them', () => {
  const js = 'const a="Ott Benjámin egyéni vállalkozó";const b="műszak";const c=`Minőség: auto`;const d="Shift change";const e="Cianotípia";const f="Orsóhőmérséklet"'
  // (`Minőség: auto` was a word of the old 3D world's diagnostics, allowed until that left)
  assert.deepEqual(jsMagyarLiteralok(js), ['műszak', 'Minőség: auto'])
  assert.deepEqual(jsMagyarLiteralok('const x="hello",y="állapot"', []), ['állapot'])
})

test('the tag sequence leaves out the language pair and spans, and keeps ids', () => {
  const hu = '<body><header><div class="nyelv"><span class="nyelv-most">HU</span><a href="/en/">EN</a></div></header><main id="tartalom"><h1>Cím <span>x</span></h1></main></body>'
  const en = '<body><header><div class="nyelv"><a href="/">HU</a><span class="nyelv-most">EN</span></div></header><main id="tartalom"><h1>Title</h1></main></body>'
  assert.deepEqual(vazSorozat(hu), ['body', 'header', 'main#tartalom', 'h1'])
  assert.equal(elsoElteres(vazSorozat(hu), vazSorozat(en)), null)
  const drift = elsoElteres(vazSorozat(hu), vazSorozat(en.replace('<h1>Title</h1>', '<h2>Title</h2>')))
  assert.equal(drift.index, 3)
  assert.match(drift.hu, /^h1/)
  assert.equal(elsoElteres(['a', 'b'], ['a']).index, 1)
})

test('an entry marked data-csak-hu is left out of the tag sequence and found for the English pages', () => {
  const hu = '<body><footer><ul><li><a href="/impresszum/">Impresszum</a></li><li data-csak-hu=""><a href="/cra-elozures/"><span>x</span></a></li></ul><p data-csak-hu="">egy <a href="/cra-elozures/">link</a></p></footer></body>'
  const en = '<body><footer><ul><li><a href="/en/imprint/">Imprint</a></li></ul></footer></body>'
  assert.equal(elsoElteres(vazSorozat(hu), vazSorozat(en)), null)
  assert.equal(huCsakElemek(hu).length, 2)
  assert.deepEqual(huCsakElemek(en), [])
  // an unmarked extra entry still differs
  assert.notEqual(elsoElteres(vazSorozat(hu.replace(' data-csak-hu=""', '')), vazSorozat(en)), null)
})

test('a whole sheet marked data-csak-hu (an article with its inner paragraphs) is left out as one entry', () => {
  const hu = '<body><main><article id="a"><p>x</p></article><article id="cra" data-csak-hu=""><div><h3>CRA</h3><p>y <a href="/cra-elozures/">z</a></p></div></article></main></body>'
  const en = '<body><main><article id="a"><p>x</p></article></main></body>'
  assert.equal(elsoElteres(vazSorozat(hu), vazSorozat(en)), null)
  assert.equal(huCsakElemek(hu).length, 1)
})

test('English amounts are read with a no-break space and commas, and "Ft" or a euro sign is a problem', () => {
  const html = '<p>HUF 149,000 one-off fee</p><p>from HUF 4,900 per month</p><p>HUF&nbsp;49,000</p><script>var x="HUF 1"</script>'
  assert.deepEqual(angolOsszegek(html), [149000, 4900, 49000])
  assert.deepEqual(osszegDarabok([149000, 149000, 4900]), { 4900: 1, 149000: 2 })
  assert.deepEqual(penzHibak('<p>HUF 149,000</p>'), [])
  assert.equal(penzHibak('<p>149 000 Ft</p>').length, 1)
  assert.equal(penzHibak('<p>about €400</p>').length, 1)
  assert.equal(penzHibak('<p>EUR 400</p>').length, 1)
})
