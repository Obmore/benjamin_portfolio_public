import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { MUNKA_KEPEK, munkaRGB } from '../src/content/munka-mintak.ts'
import { blokkRacs } from '../src/content/mintak.ts'
import { ALLOMAS_MUNKAK, teny } from '../src/content/munkak.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** The keys of the home page's works (src/content/fooldal.ts FOOLDAL_MUNKAK) in source order: the order of the controller. Read from the source, since that module is a Vite module node cannot import. */
function fooldalSorrend() {
  const src = fs.readFileSync(path.join(root, 'src/content/fooldal.ts'), 'utf8')
  const blokk = /\nconst FOOLDAL_MUNKAK = \{\n([\s\S]*?)\n\} satisfies/.exec(src)
  assert.ok(blokk, 'FOOLDAL_MUNKAK in src/content/fooldal.ts')
  return [...blokk[1].matchAll(/^ {2}'?([a-z-]+)'?: \{$/gm)].map((m) => m[1])
}

// The works station's pictures (src/content/munka-mintak.ts): each work's own detail picture, as the site serves it, measured into block means. The means cannot be recomputed in a plain node run (no
// WebP decoder here), so each file is pinned by its hash and its header, and e2e/mintak.spec.ts recomputes the means from the pixels a browser decodes.

/** The canvas size a WebP file's header declares (the simple lossy, lossless and extended layouts). */
function webpMeret(b) {
  assert.equal(b.toString('latin1', 0, 4), 'RIFF')
  assert.equal(b.toString('latin1', 8, 12), 'WEBP')
  const fajta = b.toString('latin1', 12, 16)
  if (fajta === 'VP8 ') {
    assert.deepEqual([b[23], b[24], b[25]], [0x9d, 0x01, 0x2a], 'the key frame start code')
    return { szelesseg: b.readUInt16LE(26) & 0x3fff, magassag: b.readUInt16LE(28) & 0x3fff }
  }
  if (fajta === 'VP8L') {
    assert.equal(b[20], 0x2f, 'the lossless signature')
    const v = b.readUInt32LE(21)
    return { szelesseg: (v & 0x3fff) + 1, magassag: ((v >>> 14) & 0x3fff) + 1 }
  }
  assert.equal(fajta, 'VP8X')
  return { szelesseg: b.readUIntLE(24, 3) + 1, magassag: b.readUIntLE(27, 3) + 1 }
}

test('Munkák: one picture per work of the home page, in the order of its controller, each the detail picture the site already shows', () => {
  const sorrend = fooldalSorrend()
  assert.equal(sorrend.length, 5)
  assert.deepEqual(
    MUNKA_KEPEK.map((k) => k.id),
    sorrend,
  )
  assert.deepEqual([...ALLOMAS_MUNKAK], sorrend, 'the station\'s order (the page\'s works stops) is the controller\'s')
  for (const k of MUNKA_KEPEK) {
    const t = teny(k.id)
    assert.ok(t.kep, `${k.id} has a picture`)
    assert.equal(k.fajl, `public${t.kep.alap}${t.kep.egyfajl ? '' : '-1200'}.webp`, `${k.id}: the served detail picture`)
    assert.equal(k.utvonal, k.fajl.replace(/^public/, ''))
  }
})

test('Munkák: every file is the one the table was measured from (hash and header size)', () => {
  for (const k of MUNKA_KEPEK) {
    const b = fs.readFileSync(path.join(root, k.fajl))
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'), k.sha256, `${k.fajl} changed: run \`node scripts/mintak-epit.mjs\``)
    assert.deepEqual(webpMeret(b), { szelesseg: k.szelesseg, magassag: k.magassag }, k.fajl)
    const t = teny(k.id).kep
    // the facts file knows the picture's size too (the 1200 px variant of a responsive set is 1200 wide at the same ratio)
    assert.equal(Math.round((k.szelesseg * t.magassag) / t.szelesseg), k.magassag, `${k.id}: the ratio of src/content/munkak.ts`)
  }
})

test('Munkák: every grid is the block grid of its picture, 32 blocks across, and every row decodes to its RGB triples', () => {
  for (const k of MUNKA_KEPEK) {
    assert.equal(k.racs.oszlop, 32)
    const r = blokkRacs(k.szelesseg, k.magassag, k.racs.oszlop)
    assert.equal(k.racs.sor, r.sor, `${k.id}: rows of the grid`)
    const rgb = munkaRGB(k)
    assert.equal(rgb.length, k.racs.oszlop * k.racs.sor * 3)
    // a fresh array each call: a caller may change it
    rgb[0] ^= 0xff
    assert.notEqual(munkaRGB(k)[0], rgb[0])
  }
})
