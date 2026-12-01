// Stage 6 (hardening) of the world home page: the slow-connection rule and the download deadline, as pure values. The browser side is e2e/hardening-halozat.spec.ts.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { LASSU_KAPCSOLAT, lassuKapcsolat } from '../src/vilag/kapu.ts'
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
