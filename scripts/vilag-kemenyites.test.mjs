// Stage 6 (hardening) of the world home page: the slow-connection rule and the download deadline, as pure values. The browser side is e2e/hardening-halozat.spec.ts.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { ERINTO_MIN_MAGOK, ERINTO_MIN_MEMORIA_GB, LASSU_KAPCSOLAT, erintoGyenge, lassuKapcsolat } from '../src/vilag/kapu.ts'
import { MIN_KOCKA_MS, kockaKihagy } from '../src/vilag/letra.ts'
import { LETOLTES_HATARIDO_MS, letoltesHatarido } from '../src/site/vilag-fooldal/hatarido.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('2G and slow-2g keep the world home page out; 3g, 4g and an unknown connection do not', () => {
  for (const t of ['2g', 'slow-2g']) assert.equal(lassuKapcsolat(t), true, t)
  for (const t of ['3g', '4g', undefined, '', 'slow-3g', '2g ', 'x2g']) assert.equal(lassuKapcsolat(t), false, String(t))
})

test('the head script of index.html tests the same slow-connection pattern as the gate and hands its WebGL verdict to main.ts', async () => {
  const fej = await readFile(path.join(root, 'index.html'), 'utf8')
  assert.ok(fej.includes(`/${LASSU_KAPCSOLAT.source}/.test(n.connection.effectiveType)`), 'the head script tests effectiveType with LASSU_KAPCSOLAT of src/vilag/kapu.ts')
  assert.ok(fej.includes('w.__vilagFejKapu = ok'), 'the head script records its WebGL verdict')
  const main = await readFile(path.join(root, 'src/site/main.ts'), 'utf8')
  assert.ok(main.includes('window.__vilagFejKapu ??'), 'main.ts reuses the head verdict before making its own context')
})

test('the download deadline is under the 45 s the hardening spec allows, and only a positive finite override shortens it', () => {
  assert.ok(LETOLTES_HATARIDO_MS > 5_000 && LETOLTES_HATARIDO_MS < 45_000, String(LETOLTES_HATARIDO_MS))
  assert.equal(letoltesHatarido(undefined), LETOLTES_HATARIDO_MS)
  assert.equal(letoltesHatarido({}), LETOLTES_HATARIDO_MS)
  assert.equal(letoltesHatarido({ letoltesHatarido: 3000 }), 3000)
  for (const rossz of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) assert.equal(letoltesHatarido({ letoltesHatarido: rossz }), LETOLTES_HATARIDO_MS, String(rossz))
})

test('a touch device is weak below 4 GB of memory or below 4 cores; what the browser does not report does not count against it', () => {
  assert.equal(ERINTO_MIN_MEMORIA_GB, 4)
  assert.equal(ERINTO_MIN_MAGOK, 4)
  assert.equal(erintoGyenge(8, 8), null, 'a strong phone')
  assert.equal(erintoGyenge(4, 4), null, 'the lower edge passes')
  assert.equal(erintoGyenge(undefined, undefined), null, 'Safari and Firefox report neither')
  assert.equal(erintoGyenge(undefined, 6), null, 'an iPhone reports its cores only')
  assert.equal(erintoGyenge(2, 8), 'weak-touch-device: 2 GB', '2 GB of memory')
  assert.equal(erintoGyenge(0.5, undefined), 'weak-touch-device: 0.5 GB')
  assert.equal(erintoGyenge(8, 2), 'weak-touch-device: 2 cores', '2 cores')
  assert.equal(erintoGyenge(undefined, 3), 'weak-touch-device: 3 cores')
})

test('a touch device skips a frame that comes under 9 ms after the drawn one: 60 and 90 Hz pass, 120 Hz and above are halved, a desktop is never capped', () => {
  assert.equal(MIN_KOCKA_MS, 9)
  const kor = (hz, db, erintes) => {
    let elozo = 0
    let rajzolt = 0
    for (let i = 1; i <= db; i++) {
      const most = (i * 1000) / hz
      if (!kockaKihagy(most, elozo, erintes)) {
        elozo = most
        rajzolt++
      }
    }
    return rajzolt
  }
  assert.equal(kor(60, 600, true), 600, '60 Hz: every frame')
  assert.equal(kor(90, 900, true), 900, '90 Hz: every frame')
  assert.equal(kor(120, 1200, true), 600, '120 Hz: every other frame')
  assert.equal(kor(144, 1440, true), 720, '144 Hz: about 72 a second')
  assert.equal(kor(120, 1200, false), 1200, 'a desktop draws every frame')
  assert.equal(kockaKihagy(5, 0, true), false, 'the first frame is always drawn')
})

test('the head script and the entry script admit a touch device that is not weak, with the numbers of kapu.ts', async () => {
  const fej = await readFile(path.join(root, 'index.html'), 'utf8')
  assert.ok(fej.includes(`n.deviceMemory < ${ERINTO_MIN_MEMORIA_GB}`), 'the head script tests the memory floor')
  assert.ok(fej.includes(`n.hardwareConcurrency < ${ERINTO_MIN_MAGOK}`), 'the head script tests the core floor')
  assert.ok(/var weak = !fine && /.test(fej), 'only a main pointer that is not a fine hovering one can be weak')
  assert.ok(/if \(quiet && !weak && /.test(fej), 'the world needs motion allowed and a device that is not weak')
  const main = await readFile(path.join(root, 'src/site/main.ts'), 'utf8')
  assert.ok(main.includes('erintoGyenge(navigator.deviceMemory, navigator.hardwareConcurrency) === null'), 'the entry script asks the same helper')
  assert.ok(main.includes('posztertKer()'), 'a world that gives up on a touch device leaves the poster page behind')
})

test('the touch layout flag (vf-folyam) is set by the same pointer rule in the head script and the entry script, and every way back to the plain page takes it off', async () => {
  const fej = await readFile(path.join(root, 'index.html'), 'utf8')
  const main = await readFile(path.join(root, 'src/site/main.ts'), 'utf8')
  assert.ok(fej.includes("if (ok) { r.classList.add('vilag-var'); if (!fine) r.classList.add('vf-folyam') }"), 'the head script: the world layout, and the flow on a main pointer that is not a fine hovering one')
  assert.ok(main.includes("if (!matchMedia('(hover: hover) and (pointer: fine)').matches) root.classList.add('vf-folyam')"), 'the entry script: the same rule')
  assert.equal((main.match(/classList\.remove\('vilag-var', 'vf-folyam'\)/g) ?? []).length, 2, 'both ways back (the world gives up; the full gate says no) take the flow off with the world layout')
  assert.ok(fej.includes("classList.remove('jel-var', 'vilag-var', 'vf-folyam')"), 'the head script\'s own fallbacks take it off too')
  const host = await readFile(path.join(root, 'src/site/vilag-fooldal/vilag-fooldal.ts'), 'utf8')
  assert.ok(host.includes("root.classList.remove('vilag-var', 'vf-folyam')"), 'the world host takes it off when it exits')
  const css = await readFile(path.join(root, 'src/site/fooldal/vilag-elrendezes.css'), 'utf8')
  assert.ok(!/(^|[\s,])\.vf-folyam/.test(css.replace(/:root\.vilag-var\.vf-folyam/g, '')), 'every flow rule is under the world layout class, so the plain page never feels it')
})
