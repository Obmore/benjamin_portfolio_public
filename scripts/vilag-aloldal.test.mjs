// The subpages' live world (owner pick 2026-12-08, concept B "Olvasó út", src/site/vilag-aloldal/): the head script of a page with a world is the home page's gate, the page's world rests where
// the chapter does, and the world's layout never reaches the still page. The browser side is e2e/vilag-aloldal.spec.ts.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { LASSU_KAPCSOLAT, SZOFTVERES } from '../src/vilag/kapu.ts'
import { FEJEZETEK, MUNKA_SETA, SZAKASZOK, munkaPl } from '../src/vilag/idovonal.ts'
import { ALOLDAL_VILAGOK, UTVONAL, munkaP } from '../src/site/vilag-aloldal/oldalak.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const olvas = (rel) => readFile(path.join(root, rel), 'utf8')
/** The pages with a live world, each with its page entry. */
const OLDALAK = [
  { html: 'megrendeles/index.html', belepo: 'src/site/megrendeles.ts', vilag: 'csomagok', lap: 'src/site/csomagok.css' },
  { html: 'munkaim/index.html', belepo: 'src/site/munkaim.ts', vilag: 'munkaim', lap: 'src/site/munkaim.css' },
]
/** A selector list split at its top-level commas (not inside `:is(…)`). */
function lista(s) {
  const ki = []
  let melyseg = 0
  let elem = ''
  for (const c of s) {
    if (c === '(') melyseg++
    if (c === ')') melyseg--
    if (c === ',' && melyseg === 0) {
      ki.push(elem.trim())
      elem = ''
    } else elem += c
  }
  if (elem.trim()) ki.push(elem.trim())
  return ki
}

test('a subpage\'s head script is the home page\'s world gate (the same conditions, the same software-renderer list, the same slow-connection pattern)', async () => {
  const fooldal = await olvas('index.html')
  for (const o of OLDALAK) {
    const fej = await olvas(o.html)
    const kozos = [
      'prefers-reduced-motion: no-preference',
      '(hover: hover) and (pointer: fine)',
      "var weak = !fine && ((n.deviceMemory !== undefined && n.deviceMemory < 4) || (n.hardwareConcurrency !== undefined && n.hardwareConcurrency < 4))",
      "sessionStorage.getItem('vilag-nezet') !== 'sima'",
      '(n.webdriver !== true || w.__vilagProba !== undefined)',
      "typeof WebGL2RenderingContext !== 'undefined'",
      '!(n.connection && n.connection.saveData)',
      `!(n.connection && /${LASSU_KAPCSOLAT.source}/.test(n.connection.effectiveType))`,
      "!matchMedia('(prefers-reduced-data: reduce)').matches",
      "getContext('webgl2', { failIfMajorPerformanceCaveat: !soft })",
      `ok = soft || !/${SZOFTVERES.source}/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))`,
    ]
    for (const s of kozos) {
      assert.ok(fooldal.includes(s), `index.html: ${s}`)
      assert.ok(fej.includes(s), `${o.html}: ${s}`)
    }
    assert.ok(fej.includes("if (ok) r.classList.add('al-vilag-var')"), `${o.html}: the world's layout only where the gate says yes`)
    assert.ok(fej.includes("hasAttribute('data-jel-modul')) r.classList.remove('al-vilag-var')"), `${o.html}: a failed page script ends the world's layout`)
    assert.ok(fej.includes("<script nomodule>document.documentElement.classList.remove('al-vilag-var')</script>"), `${o.html}: no module support, no world's layout`)
    const belepo = await olvas(o.belepo)
    assert.ok(belepo.includes("if (document.documentElement.classList.contains('al-vilag-var')) onalloModul(vilagUrl, vilagLe)"), `${o.belepo}: the world's script only under the head script's class, and its load error ends the layout`)
    assert.ok(belepo.includes("const vilagLe = () => document.documentElement.classList.remove('al-vilag-var')"), `${o.belepo}: the load error takes the layout off`)
  }
})

test('a subpage\'s world rests where its chapter rests on the home page\'s route, and the works station\'s screens where the home page\'s Munkák stops put them', async () => {
  const nyugalom = (id) => FEJEZETEK.find((f) => f.id === id).nyugalom
  const kozel = (a, b, mi) => assert.ok(Math.abs(a - b) < 1e-9, `${mi}: ${a} vs ${b}`)
  kozel(UTVONAL.bizalom, nyugalom('bizalom'), 'bizalom')
  kozel(UTVONAL.gepadat, nyugalom('gepadat'), 'gepadat')
  const sz = SZAKASZOK.find((x) => x.jelenet === 'munkak')
  kozel(UTVONAL.munkak.tol, sz.tol, 'munkak.tol')
  kozel(UTVONAL.munkak.ig, sz.ig, 'munkak.ig')
  kozel(UTVONAL.munkak.a, MUNKA_SETA.a, 'munkak.a')
  kozel(UTVONAL.munkak.b, MUNKA_SETA.b, 'munkak.b')
  // the station's screens (src/content/munkak.ts ALLOMAS_MUNKAK): the home page's stop for screen k (src/site/vilag-fooldal/utvonal.ts munkaHely) and the subpage's agree
  const allomas = (await olvas('src/content/munkak.ts')).match(/export const ALLOMAS_MUNKAK = \[([^\]]*)\]/)
  assert.ok(allomas)
  const db = allomas[1].split(',').filter((x) => x.trim()).length
  assert.equal(db, 5)
  for (let k = 0; k < db; k++) kozel(munkaP(k, db), sz.tol + (sz.ig - sz.tol) * munkaPl(k, db), `screen ${k}`)
  kozel(ALOLDAL_VILAGOK.csomagok.fejP, nyugalom('bizalom'), 'csomagok head')
  kozel(ALOLDAL_VILAGOK.munkaim.fejP, nyugalom('gepadat'), 'munkaim head')
  for (const o of OLDALAK) assert.ok(ALOLDAL_VILAGOK[o.vilag], o.vilag)
})

test('the world\'s layout never reaches the still page: every rule of the shared sheet is under the head script\'s class (or hides the world\'s own key)', async () => {
  const css = (await olvas('src/site/aloldal/elo.css')).replace(/\/\*[\s\S]*?\*\//g, '')
  const szelektorok = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1].trim()).filter((s) => s && !s.startsWith('@'))
  assert.ok(szelektorok.length > 5)
  for (const s of szelektorok) for (const egy of lista(s)) assert.ok(/al-vilag-var|alv-mozgas|alv-szo/.test(egy), egy)
  assert.match(css, /(?:^|\n)\.al \.al-sav \.alv-mozgas \{[^}]*\bdisplay: none;/, 'the key is hidden on the still page')
  // each page sheet's own world rules (its last part, from the docked column's width on)
  for (const o of OLDALAK) {
    const lap = (await olvas(o.lap)).replace(/\/\*[\s\S]*?\*\//g, '')
    const i = lap.lastIndexOf('@media (min-width: 1100px)')
    assert.ok(i > 0, `${o.lap}: the world's rules`)
    for (const [, s] of lap.slice(i).matchAll(/([^{}@]+)\{[^{}]*\}/g)) for (const egy of lista(s)) assert.ok(egy.includes('al-vilag-var'), `${o.lap}: ${egy}`)
  }
})
