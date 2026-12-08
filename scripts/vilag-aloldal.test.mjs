// The subpages' live world (owner pick 2026-12-08, concept B "Olvasó út", src/site/vilag-aloldal/): the head script of a page with a world is the home page's gate, the page's world rests where
// the chapter does, and the world's layout never reaches the still page. The browser side is e2e/vilag-aloldal.spec.ts.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { LASSU_KAPCSOLAT, SZOFTVERES } from '../src/vilag/kapu.ts'
import { FEJEZETEK } from '../src/vilag/idovonal.ts'
import { ALOLDAL_VILAGOK } from '../src/site/vilag-aloldal/oldalak.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const olvas = (rel) => readFile(path.join(root, rel), 'utf8')
/** The pages with a live world, each with its page entry. */
const OLDALAK = [{ html: 'megrendeles/index.html', belepo: 'src/site/megrendeles.ts', vilag: 'csomagok' }]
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

test('a subpage\'s world rests where its chapter rests on the home page\'s route', () => {
  const bizalom = FEJEZETEK.find((f) => f.id === 'bizalom')
  assert.ok(bizalom)
  assert.ok(Math.abs(ALOLDAL_VILAGOK.csomagok.p - bizalom.nyugalom) < 1e-9, `${ALOLDAL_VILAGOK.csomagok.p} vs ${bizalom.nyugalom}`)
  for (const o of OLDALAK) assert.ok(ALOLDAL_VILAGOK[o.vilag], o.vilag)
})

test('the world\'s layout never reaches the still page: every rule of the shared sheet is under the head script\'s class (or hides the world\'s own key)', async () => {
  const css = (await olvas('src/site/aloldal/elo.css')).replace(/\/\*[\s\S]*?\*\//g, '')
  const szelektorok = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1].trim()).filter((s) => s && !s.startsWith('@'))
  assert.ok(szelektorok.length > 5)
  for (const s of szelektorok) for (const egy of lista(s)) assert.ok(/al-vilag-var|alv-mozgas|alv-szo/.test(egy), egy)
  assert.match(css, /(?:^|\n)\.al \.al-sav \.alv-mozgas \{[^}]*\bdisplay: none;/, 'the key is hidden on the still page')
  // the page sheet's own world rules
  const lap = (await olvas('src/site/csomagok.css')).replace(/\/\*[\s\S]*?\*\//g, '')
  const vilagResz = lap.slice(lap.indexOf('@media (min-width: 1100px)'))
  for (const [, s] of vilagResz.matchAll(/([^{}@]+)\{[^{}]*\}/g)) for (const egy of lista(s)) assert.ok(egy.includes('al-vilag-var'), egy)
})
