import assert from 'node:assert/strict'
import test from 'node:test'
import { SITE_URL } from '../src/content/alapadatok.ts'
import { ANALITIKA } from '../src/content/beallitasok.ts'
import { elertSzakaszok, esemenyKovetes, mereshezBetolt, szakaszKovetes } from '../src/site/meres.ts'

// Visitor analytics loader and click reporting (src/site/meres.ts): no browser, a minimal fake document.

function fakeDoc() {
  const head = { children: [], appendChild(el) { this.children.push(el) } }
  const listeners = []
  return {
    head,
    listeners,
    createElement: (tag) => ({ tag, attrs: {}, setAttribute(k, v) { this.attrs[k] = v } }),
    addEventListener: (type, fn, options) => listeners.push({ type, fn, options }),
  }
}

test('the setting names Umami Cloud with a script URL and a website id', () => {
  assert.equal(ANALITIKA?.szolgaltato, 'umami')
  assert.equal(ANALITIKA?.szkript, 'https://cloud.umami.is/script.js')
  assert.match(ANALITIKA?.azonosito ?? '', /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
})

test('on the production host the script tag has the right src, async and data-website-id', () => {
  for (const host of ['ev.ottbenjamin.hu']) {
    const doc = fakeDoc()
    const el = mereshezBetolt(ANALITIKA, host, doc)
    assert.ok(el, host)
    assert.equal(doc.head.children.length, 1)
    assert.equal(el.tag, 'script')
    assert.equal(el.src, ANALITIKA.szkript)
    assert.equal(el.async, true)
    assert.equal(el.attrs['data-website-id'], ANALITIKA.azonosito)
    assert.equal(el.attrs['data-do-not-track'], 'true')
    assert.equal(el.attrs['data-exclude-hash'], 'true')
  }
})

test('production hosts come from the canonical site URL', () => {
  const host = new URL(SITE_URL).hostname
  assert.equal(host, 'ev.ottbenjamin.hu')
  assert.ok(mereshezBetolt(ANALITIKA, host, fakeDoc()))
  // The apex is the career site since the domain split, and a subdomain has no www form: neither measures.
  assert.equal(mereshezBetolt(ANALITIKA, 'ottbenjamin.hu', fakeDoc()), null)
  assert.equal(mereshezBetolt(ANALITIKA, `www.${host}`, fakeDoc()), null)
})

test('each opt-out signal keeps the script away; without a signal it is added', () => {
  const jelek = [
    [{ doNotTrack: '1' }, {}],
    [{}, { doNotTrack: '1' }],
    [{ globalPrivacyControl: true }, {}],
  ]
  for (const [nav, win] of jelek) {
    const doc = fakeDoc()
    assert.equal(mereshezBetolt(ANALITIKA, 'ev.ottbenjamin.hu', doc, nav, win), null, JSON.stringify([nav, win]))
    assert.equal(doc.head.children.length, 0)
  }
  for (const [nav, win] of [[{ doNotTrack: '0', globalPrivacyControl: false }, { doNotTrack: null }], [{ doNotTrack: 'unspecified' }, { doNotTrack: 'unspecified' }], [{}, {}]]) {
    const doc = fakeDoc()
    assert.ok(mereshezBetolt(ANALITIKA, 'ev.ottbenjamin.hu', doc, nav, win))
    assert.equal(doc.head.children.length, 1)
  }
})

test('nothing is injected on any other host, or when the setting is null', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]', 'obmore.github.io', 'ottbenjamin.hu', 'www.ottbenjamin.hu', 'preview.ottbenjamin.hu', 'ev.ottbenjamin.hu.example.com', 'xev.ottbenjamin.hu', '']) {
    const doc = fakeDoc()
    assert.equal(mereshezBetolt(ANALITIKA, host, doc), null, host)
    assert.equal(doc.head.children.length, 0, host)
  }
  const doc = fakeDoc()
  assert.equal(mereshezBetolt(null, 'ev.ottbenjamin.hu', doc), null)
  assert.equal(doc.head.children.length, 0)
})

test('the click listener is one capture, passive listener that reports the closest data-esemeny and never throws', () => {
  const doc = fakeDoc()
  const calls = []
  esemenyKovetes(doc, { umami: { track: (nev) => calls.push(nev) } })
  assert.equal(doc.listeners.length, 1)
  const [{ type, fn, options }] = doc.listeners
  assert.equal(type, 'click')
  assert.deepEqual(options, { capture: true, passive: true })
  // Node has no DOM Element class: define a stand-in so the listener's `instanceof Element` check can pass here.
  // A target that is not an Element (the `{}` below) is ignored.
  globalThis.Element ??= class {}
  const gomb = Object.assign(new globalThis.Element(), { closest: (sel) => (sel === '[data-esemeny]' ? gomb : null), getAttribute: () => 'email' })
  const belso = Object.assign(new globalThis.Element(), { closest: () => gomb })
  fn({ target: belso })
  fn({ target: Object.assign(new globalThis.Element(), { closest: () => null }) })
  fn({ target: {} })
  assert.deepEqual(calls, ['email'])
  // umami missing or throwing: no exception reaches the caller.
  const doc2 = fakeDoc()
  esemenyKovetes(doc2, {})
  assert.doesNotThrow(() => doc2.listeners[0].fn({ target: belso }))
  const doc3 = fakeDoc()
  esemenyKovetes(doc3, { umami: { track: () => { throw new Error('boom') } } })
  assert.doesNotThrow(() => doc3.listeners[0].fn({ target: belso }))
})

// ---------- the reading depth (szakaszKovetes) ----------

const hely = (top, height = 300) => ({ top, bottom: top + height })

test('a section is reached when its top is above 60% of the window; the last one when its bottom is in the window', () => {
  assert.equal(elertSzakaszok([hely(601), hely(1200), hely(1800)], 1000), 0)
  assert.equal(elertSzakaszok([hely(599), hely(1200), hely(1800)], 1000), 1)
  // a jump past the first two reaches them too
  assert.equal(elertSzakaszok([hely(-900), hely(-300), hely(500), hely(1500)], 1000), 3)
  // the page ends before the last section could rise to the line
  assert.equal(elertSzakaszok([hely(-900), hely(700)], 1000), 2)
  assert.equal(elertSzakaszok([hely(-900), hely(702)], 1000), 1)
  assert.equal(elertSzakaszok([], 1000), 0)
})

/** A page of 300 px sections with a window of 1000 px and a hand-driven clock. */
function fakeLap({ lang = 'hu', oldal = 'weboldal', nevek = ['munkak', 'bemutatkozo', 'vege'], elso = 1100, umami = true, visibilityState = 'visible', readyState = 'complete' } = {}) {
  const hivasok = []
  const figyelok = {}
  const ir = (type, fn) => (figyelok[type] ??= []).push(fn)
  const orak = []
  const lap = { y: 0 }
  const szakaszok = nevek.map((nev, i) => ({ getAttribute: () => nev, getBoundingClientRect: () => hely(elso + i * 1000 - lap.y) }))
  const doc = {
    visibilityState,
    readyState,
    documentElement: { lang },
    querySelector: () => (oldal ? { getAttribute: () => oldal } : null),
    querySelectorAll: () => szakaszok,
    addEventListener: ir,
  }
  const win = { innerHeight: 1000, addEventListener: ir, setTimeout: (fn) => orak.push(fn) }
  if (umami) win.umami = { track: (nev) => void hivasok.push(nev) }
  return {
    doc, win, hivasok, figyelok, orak,
    ora() { for (const fn of orak.splice(0)) fn() },
    esemeny(type) { for (const fn of figyelok[type] ?? []) fn() },
    gorget(y) { lap.y = y; this.esemeny('scroll') },
  }
}

test('one event per section, in page order, once per page view; nothing before a scroll reaches one', () => {
  const l = fakeLap()
  szakaszKovetes(l.doc, l.win)
  l.ora()
  assert.deepEqual(l.hivasok, [])
  l.gorget(600)
  l.gorget(620)
  assert.equal(l.orak.length, 1, 'one look per interval, however many scroll events')
  l.ora()
  assert.deepEqual(l.hivasok, ['weboldal/munkak'])
  l.gorget(0)
  l.ora()
  l.gorget(2600)
  l.ora()
  assert.deepEqual(l.hivasok, ['weboldal/munkak', 'weboldal/bemutatkozo', 'weboldal/vege'])
  l.gorget(0)
  assert.equal(l.orak.length, 0, 'after the last section nothing is left to look at')
  l.esemeny('pagehide')
  assert.equal(l.hivasok.length, 3)
})

test('leaving sends the last position at once, in the English page under its own name', () => {
  const l = fakeLap({ lang: 'en' })
  szakaszKovetes(l.doc, l.win)
  l.gorget(1600)
  l.doc.visibilityState = 'hidden'
  l.esemeny('visibilitychange')
  assert.deepEqual(l.hivasok, ['en/weboldal/munkak', 'en/weboldal/bemutatkozo'])
  l.esemeny('pagehide')
  l.ora()
  assert.equal(l.hivasok.length, 2)
})

test('a background tab that was never seen reports nothing; once shown it does', () => {
  const l = fakeLap({ visibilityState: 'hidden', elso: 100 })
  szakaszKovetes(l.doc, l.win)
  l.ora()
  l.esemeny('pagehide')
  assert.deepEqual(l.hivasok, [])
  l.doc.visibilityState = 'visible'
  l.esemeny('visibilitychange')
  l.ora()
  assert.deepEqual(l.hivasok, ['weboldal/munkak'])
})

test('no section goes out before the page view: the document must be complete and Umami loaded', () => {
  const l = fakeLap({ elso: 100, umami: false, readyState: 'interactive' })
  const szkript = { addEventListener: (type, fn) => (l.figyelok[`szkript-${type}`] ??= []).push(fn) }
  szakaszKovetes(l.doc, l.win, szkript)
  l.ora()
  l.win.umami = { track: (nev) => void l.hivasok.push(nev) }
  l.esemeny('szkript-load')
  l.ora()
  assert.deepEqual(l.hivasok, [])
  l.doc.readyState = 'complete'
  l.esemeny('load')
  l.ora()
  assert.deepEqual(l.hivasok, ['weboldal/munkak'])
})

test('a page without marks adds no listener; a throwing tracker never reaches the visitor', () => {
  for (const l of [fakeLap({ oldal: null }), fakeLap({ nevek: [] })]) {
    szakaszKovetes(l.doc, l.win)
    assert.deepEqual(l.figyelok, {})
    assert.equal(l.orak.length, 0)
  }
  const l = fakeLap({ elso: 100 })
  l.win.umami = { track: () => { throw new Error('boom') } }
  szakaszKovetes(l.doc, l.win)
  assert.doesNotThrow(() => l.ora())
})

test('leaving by pagehide alone sends the last position', () => {
  const l = fakeLap()
  szakaszKovetes(l.doc, l.win)
  l.gorget(600)
  l.esemeny('pagehide')
  assert.deepEqual(l.hivasok, ['weboldal/munkak'])
})

test('Umami that arrives after the window has loaded gets the depth from its own load event, even if the visitor has scrolled back', () => {
  const l = fakeLap({ umami: false })
  const szkript = { addEventListener: (type, fn) => (l.figyelok[`szkript-${type}`] ??= []).push(fn) }
  szakaszKovetes(l.doc, l.win, szkript)
  l.esemeny('load')
  l.gorget(1600)
  l.ora()
  l.gorget(0)
  l.ora()
  l.win.umami = { track: (nev) => void l.hivasok.push(nev) }
  l.esemeny('szkript-load')
  l.ora()
  assert.deepEqual(l.hivasok, ['weboldal/munkak', 'weboldal/bemutatkozo'])
})

test('a section waits for the one before it to arrive; leaving does not wait, and nothing goes out twice', async () => {
  const l = fakeLap()
  const kesz = []
  l.win.umami = { track: (nev) => new Promise((ok) => { l.hivasok.push(nev); kesz.push(ok) }) }
  szakaszKovetes(l.doc, l.win)
  l.gorget(2600)
  l.ora()
  assert.deepEqual(l.hivasok, ['weboldal/munkak'])
  kesz[0]()
  await new Promise((ok) => setImmediate(ok))
  assert.deepEqual(l.hivasok, ['weboldal/munkak', 'weboldal/bemutatkozo'])
  l.esemeny('pagehide')
  kesz[1]()
  await new Promise((ok) => setImmediate(ok))
  assert.deepEqual(l.hivasok, ['weboldal/munkak', 'weboldal/bemutatkozo', 'weboldal/vege'])
})

test('a click is reported after the section it happened in', () => {
  const l = fakeLap()
  esemenyKovetes(l.doc, l.win, szakaszKovetes(l.doc, l.win))
  l.gorget(600)
  globalThis.Element ??= class {}
  const gomb = Object.assign(new globalThis.Element(), { closest: () => gomb, getAttribute: () => 'fo-gomb' })
  l.figyelok.click[0]({ target: gomb })
  assert.deepEqual(l.hivasok, ['weboldal/munkak', 'fo-gomb'])
})
