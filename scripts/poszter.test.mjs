// The poster of the opening (src/site/fooldal/poszter-rajz.ts): the Jelfutás picture as a still SVG for the visitors the 3D world is not for. Pure: no DOM, no randomness.
// What the tests hold on to: the same markup on every run, the clean line carries every true sample of the machine's shift at the height the scene gives it (the poster adds no value of its own),
// every dot stays in the box, the markup stays small, no colour is written into the markup (the stylesheet paints it with the tokens), and the page outline is the scene's own shape list.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { MINTAK } from '../src/content/mintak.ts'
import { ALAKOK } from '../src/vilag/jelfutas-alak.ts'
import { POSZTER_ELRENDEZES as E, PH, PW, poszterRajz } from '../src/site/fooldal/poszter-rajz.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ERTEKEK = MINTAK.gepadat.ertekek
const R = poszterRajz(ERTEKEK)
const szamok = (s) => (s.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number)
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

test('the poster is the same on every run (no randomness)', () => {
  assert.deepEqual(poszterRajz(ERTEKEK), R)
})

test('the clean line carries every true sample, at the height the scene gives it', () => {
  const adat = szamok(R.vonal)
  assert.equal(adat.length, ERTEKEK.length * 2, 'one point (x, y) per sample')
  assert.ok(R.vonal.startsWith('M') && R.vonal.split('l').length === 2 && !/[^0-9.\-\sl]/.test(R.vonal.slice(1)), 'one M, one l and relative steps only')
  let x = adat[0]
  let y = adat[1]
  const min = Math.min(...ERTEKEK)
  const max = Math.max(...ERTEKEK)
  const n = ERTEKEK.length
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      x += adat[2 * i]
      y += adat[2 * i + 1]
    }
    const u = i / (n - 1)
    const kell = E.yAlap - ((ERTEKEK[i] - min) / (max - min) - 0.5) * 2 * E.amp
    const vart = kell + (E.yAlap - kell) * smoothstep(0.9, 1, u) // the last stretch settles to the page outline's door: a geometry, not a value
    assert.ok(Math.abs(y - vart) < 0.2, `sample ${i}: y ${y.toFixed(2)} vs ${vart.toFixed(2)}`)
    assert.ok(Math.abs(x - (E.x0 + (E.x1 - E.x0) * u)) < 0.2, `sample ${i}: x`)
  }
  assert.ok(x > E.kx - 2 && x < E.kx + 6, 'the line ends at the page outline\'s door')
})

test('every dust dot stays inside the box, in the groups the stylesheet knows', () => {
  let osszes = 0
  for (const k of ['nyers1', 'nyers2', 'szorvany', 'tiszta', 'finom']) {
    const s = R[k]
    assert.ok(/^M-?\d+ -?\d+h0/.test(s) || s === '', `${k}: starts with an M`)
    assert.ok(!/NaN|undefined|Infinity/.test(s), `${k}: no stray words`)
    const adat = szamok(s.replace(/h0/g, ''))
    assert.equal(adat.length % 2, 0, `${k}: whole points`)
    let x = 0
    let y = 0
    for (let i = 0; i < adat.length; i += 2) {
      x += adat[i]
      y += adat[i + 1]
      assert.ok(x >= -8 && x <= PW + 8 && y >= 0 && y <= PH, `${k}: dot ${i / 2} at ${x}, ${y} is outside the box`)
      osszes++
    }
  }
  assert.ok(osszes > 1500, `enough dust to read as a cloud: ${osszes}`)
})

test('the picture reads as the scene does: raw dust at the left, clean dust near the line, a lit page outline at the right', () => {
  const kozepX = (s) => {
    const a = szamok(s.replace(/h0/g, ''))
    let x = 0
    let t = 0
    for (let i = 0; i < a.length; i += 2) {
      x += a[i]
      t += x
    }
    return t / (a.length / 2)
  }
  assert.ok(kozepX(R.nyers1) < kozepX(R.tiszta), 'the raw dust lies left of the clean dust')
  assert.ok(R.keret.length > 10 && R.cellak.length > 5, 'the outline and its lit cells')
  assert.equal(R.keret.length, ALAKOK.filter((a) => a[5] === 0).length, 'every outline shape of the scene is drawn')
  for (const k of R.keret) assert.ok(k.x >= E.kx - 0.2 && k.x + k.w <= E.kx + E.kw + 0.2 && k.y >= E.ky - 0.2 && k.y + k.h <= E.ky + E.kh + 0.2, 'inside the outline box')
  for (const c of R.cimkeX) assert.ok(c >= 0 && c < 100, 'a caption stands on the picture')
  assert.ok(R.cimkeX[0] < R.cimkeX[1] && R.cimkeX[1] < R.cimkeX[2], 'the captions run left to right')
})

test('the markup is small and carries no colour (the stylesheet paints it with the tokens)', async () => {
  const meret = [R.vonal, R.nyers1, R.nyers2, R.szorvany, R.tiszta, R.finom].reduce((a, s) => a + s.length, 0)
  assert.ok(meret < 40_000, `the paths are ${meret} bytes`)
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|oklch\(/i.test(JSON.stringify(R)), 'no colour in the poster data')
  const jsx = await readFile(path.join(root, 'src/site/fooldal/Poszter.tsx'), 'utf8')
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|fill="|stroke="/i.test(jsx), 'no colour in the component')
  assert.ok(jsx.includes('aria-hidden="true"'), 'the poster is decorative')
  const css = await readFile(path.join(root, 'src/site/fooldal/poszter.css'), 'utf8')
  for (const t of ['--jel', '--jel-forro', '--tinta', '--tinta-halk']) assert.ok(css.includes(`var(${t})`), `${t} paints the poster`)
  assert.ok(!/animation|transition|@keyframes/.test(css), 'the poster does not move')
})

test('the head script and the entry script put the poster where the world does not run (reduced motion, a touch device the world did not admit), and automation opts in like it does for the world', async () => {
  const fej = await readFile(path.join(root, 'index.html'), 'utf8')
  assert.ok(fej.includes("classList.add('poszter-var')"), 'the head script sets poszter-var')
  assert.ok(/\(!quiet \|\| !fine\) && \(n\.webdriver !== true \|\| w\.__vilagProba !== undefined\)/.test(fej), 'reduced motion or a non-fine main pointer, outside automation')
  assert.ok(/if \(quiet && !weak && /.test(fej), 'the world needs motion allowed and a device that is not weak (a touch device is admitted, see vilag-kemenyites.test.mjs)')
  const main = await readFile(path.join(root, 'src/site/main.ts'), 'utf8')
  assert.ok(main.includes("matchMedia('(hover: hover) and (pointer: fine)').matches"), 'the entry script tests the same pointer')
})
