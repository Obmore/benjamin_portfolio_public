// Chapter 4, "Bizalom": the small scene of the Látványpékség v1 route (owner decision 2026-12-03, "A meglévő jelenetek": the existing scenes stay and ONE small, data-free scene is new). The particles
// settle into a line with one node per step of a job, left to right: the first node (where the visitor writes the letter) is hot, the others quiet; a signal runs along the line between them. It is
// the "Hogyan megy" row of the Bizalom stop's label drawn as a picture, and nothing else: no number, no reading, no label, no sample, so there is no value in it that would need a source. The steps' words
// are the page's (src/content/hat-megallo.ts `BIZALOM.lepesek`; scripts/vilag-bizalom.test.mjs keeps the node count equal to the number of steps). Pure: no DOM, no GL (kepzes.ts draws it).
import { CSOPORT_MAX, VONAL_RETEG, VONAL_SZIN, VonalEpito, hash01, type Cel, type KepzesAdat } from './cel.ts'
import { korl, sm, type V3 } from './matek.ts'

/** The nodes' spacing, the floor's height and the camera's field of view, in world units and radians. */
export const BIZ = { kozt: 2.2, padlo: -2.3, fov: (46 * Math.PI) / 180, elo: 2.4, tick: 0.6 } as const

/** The x of node `i` of `n` (the line is centred on the origin). */
export const csomopontX = (i: number, n: number): number => (i - (n - 1) / 2) * BIZ.kozt

/** The group of the line itself (the lead-in, the links between the nodes, the lead-out): it never dims. Node `i` is group `i`, so the page can light one step and let the others fall back (jelolok-lap.ts). */
export const VONAL_CSOPORT = CSOPORT_MAX - 1
/** The half width of a node's box (world units): the ring and its glow; the box is as tall as the tick. */
const CSOMO_FEL = 0.55

/**
 * The exit after the last step (owner pick 2026-12-09, concept B "Menetrend kijárattal"): the line forks. The lead-out goes on (group n, lit: "Folytatjuk") and a quieter branch leaves the line, bends
 * down and ends in a bar (group n + 1: "Nem folytatja"). They are two more parts for the page's markers after the nodes: part n is the way on, part n + 1 the way out.
 */
export const KIJARAT = { elag: 0.35, vege: 1.6, le: 0.8, sav: 0.22 } as const

/** Where the way on's marker stands, after the last node (world units): short of the arrowhead (BIZ.elo), so its tag stays inside the free area where the line is crowded. */
const TOVABB_X = 1.75

export interface BizalomAdat extends KepzesAdat {
  /** The number of nodes, and the box that holds the whole picture in the world (the camera frames it, the page's label stands beside it). */
  csomopontok: number
  /** The number of parts the page's markers stand on: the nodes, and with the exit the way on and the way out after them. */
  reszek: number
  /** Whether the line forks after the last node. */
  kijarat: boolean
  doboz: { x0: number; x1: number; y0: number; y1: number }
  /** The four corners of part `i`'s box in the world (the page's marker stands on its ring: the world publishes the box on screen, `TargyHely.reszek`). Node `i` for i < csomopontok, then the exit's two parts. */
  csomoSarkok(i: number): readonly V3[]
  /** The point of part `i` the page's marker stands on: for a node the top of its tick, above the ring; for the exit's parts the end of the way on and the top of the way out's bar. */
  csomoHorgony(i: number): V3
}

/** The scene's data for a line of `n` nodes (the number of steps in the label); `kijarat`: the line forks after the last node (the home page's stop; a subpage's line has none). */
export function bizalomAdat(n: number, kijarat = false): BizalomAdat {
  if (!Number.isInteger(n) || n < 2) throw new Error(`bizalom: a line needs at least two nodes, got ${n}`)
  if (n > VONAL_CSOPORT) throw new Error(`bizalom: at most ${VONAL_CSOPORT} nodes (one group each, the last group is the line), got ${n}`)
  const reszek = n + (kijarat ? 2 : 0)
  if (reszek > VONAL_CSOPORT) throw new Error(`bizalom: at most ${VONAL_CSOPORT} parts with the exit (one group each), got ${reszek}`)
  const celok: Cel[] = []
  const x0 = csomopontX(0, n)
  const x1 = csomopontX(n - 1, n)
  /** The way on is its own group with the exit, so the page can light it by itself; without the exit the lead-out belongs to the line. */
  const tovabb = kijarat ? n : VONAL_CSOPORT
  const kilep = n + 1
  // the lead-in comes from before the first node, the lead-out leaves after the last: the line reads as a process that goes on, not as a bar
  celok.push({ a: [x0 - BIZ.elo, 0, 0], d: [BIZ.elo - 0.3, 0, 0], gain: 0.6, kes: 0.02, folyas: 0.18, szoras: 0.03, ismet: 10, meret: 0.7, csoport: VONAL_CSOPORT })
  for (let i = 0; i < n; i++) {
    const x = csomopontX(i, n)
    // formation runs left to right along the line, so the steps appear in their order
    const kes = 0.04 + 0.66 * (i / (n - 1))
    const hot = i === 0 ? 1 : 0.15
    // the first node (where the visitor writes the letter) is the brightest, the others quieter, so the line reads as a process that starts at the visitor's letter
    const ero = i === 0 ? 1 : 0.55
    celok.push({ a: [x, 0, 0], gyuru: true, gain: 1.15 * ero, kes, hot, meret: 1.5, csoport: i })
    celok.push({ a: [x, 0, 0], gain: 1.3 * ero, kes: kes + 0.03, hot, meret: 1.4, szoras: 0.1, ismet: 10, csoport: i })
    celok.push({ a: [x, -BIZ.tick, 0], d: [0, 2 * BIZ.tick, 0], gain: 0.8, kes: kes + 0.02, hot: 0, meret: 0.8, szoras: 0.02, ismet: 6, csoport: i })
    if (i < n - 1) celok.push({ a: [x + 0.3, 0, 0], d: [BIZ.kozt - 0.6, 0, 0], gain: 0.9, kes: kes + 0.04 + 0.01 * hash01(i, 7), folyas: 0.18, szoras: 0.03, ismet: 14, meret: 0.7, csoport: VONAL_CSOPORT })
  }
  celok.push({ a: [x1 + 0.3, 0, 0], d: [BIZ.elo - 0.3, 0, 0], gain: 0.6, kes: 0.74, folyas: 0.18, szoras: 0.03, ismet: 10, meret: 0.7, csoport: tovabb })
  // the way out: a quieter branch that leaves the line after the last node, bends down and ends in a bar (the picture of "I stop here")
  const ut: V3[] = [[x1 + KIJARAT.elag, 0, 0], [x1 + 0.9, -0.1, 0], [x1 + 1.35, -0.45, 0], [x1 + KIJARAT.vege, -KIJARAT.le, 0]]
  const sav: [V3, V3] = [[x1 + KIJARAT.vege, -KIJARAT.le + KIJARAT.sav, 0], [x1 + KIJARAT.vege, -KIJARAT.le - KIJARAT.sav, 0]]
  if (kijarat) {
    for (let k = 0; k + 1 < ut.length; k++) {
      const a = ut[k]!
      const b = ut[k + 1]!
      celok.push({ a, d: [b[0] - a[0], b[1] - a[1], 0], gain: 0.55, kes: 0.76 + 0.02 * k, folyas: 0.12, szoras: 0.03, ismet: 6, meret: 0.7, csoport: kilep })
    }
    celok.push({ a: sav[0], d: [0, sav[1][1] - sav[0][1], 0], gain: 0.9, kes: 0.84, szoras: 0.02, ismet: 6, meret: 0.9, csoport: kilep })
  }

  const doboz = { x0: x0 - BIZ.elo, x1: x1 + BIZ.elo, y0: kijarat ? -KIJARAT.le - KIJARAT.sav : -BIZ.tick, y1: BIZ.tick }
  const vonalak = new VonalEpito()
  // the spine: one hairline along the whole line (the data pen), a drop line from each node to the floor, and the crop marks of the picture's frame. A line's colour class carries its group
  // (+ 4 x group, as in munkaallomas.ts): the spine, the frame and the floor are the line's own group and never dim; a node's drop line is the node's group and follows its step
  const sajat = 4 * VONAL_CSOPORT
  vonalak.seg([doboz.x0, 0, 0], [doboz.x1, 0, 0], VONAL_RETEG.szal, VONAL_SZIN.toll + sajat, 0.6)
  for (let i = 0; i < n; i++) vonalak.seg([csomopontX(i, n), -BIZ.tick, 0], [csomopontX(i, n), BIZ.padlo, 0], VONAL_RETEG.vezeto, VONAL_SZIN.tinta + 4 * i, 0.5)
  if (kijarat) {
    // the way on ends in an arrowhead (hairlines, its own group), the way out is a hairline along its particles and the bar, so both read as drawn, not only as drifting dust
    const xe = x1 + BIZ.elo
    vonalak.seg([xe - 0.3, 0.2, 0], [xe, 0, 0], VONAL_RETEG.szal, VONAL_SZIN.toll + 4 * tovabb, 0.8)
    vonalak.seg([xe - 0.3, -0.2, 0], [xe, 0, 0], VONAL_RETEG.szal, VONAL_SZIN.toll + 4 * tovabb, 0.8)
    vonalak.vonal(ut, VONAL_RETEG.szal, VONAL_SZIN.toll + 4 * kilep, () => 0.45)
    vonalak.seg(sav[0], sav[1], VONAL_RETEG.szal, VONAL_SZIN.toll + 4 * kilep, 0.9)
  }
  const m = 0.7
  for (const [x, y, sx, sy] of [[doboz.x0 - m, doboz.y1 + m, 1, -1], [doboz.x1 + m, doboz.y1 + m, -1, -1], [doboz.x0 - m, doboz.y0 - m, 1, 1], [doboz.x1 + m, doboz.y0 - m, -1, 1]] as const) {
    vonalak.seg([x, y, 0], [x + 0.6 * sx, y, 0], VONAL_RETEG.keret, VONAL_SZIN.tinta + sajat, 0.8)
    vonalak.seg([x, y, 0], [x, y + 0.6 * sy, 0], VONAL_RETEG.keret, VONAL_SZIN.tinta + sajat, 0.8)
  }
  // the floor: rails into the distance and rungs across (the same stage as the address scene)
  for (let x = -12; x <= 12; x += 1.5) vonalak.seg([x, BIZ.padlo, 4], [x, BIZ.padlo, -34], VONAL_RETEG.padlo, VONAL_SZIN.tinta + sajat, 0.7)
  for (let z = 4; z >= -34; z -= 2.5) vonalak.seg([-12, BIZ.padlo, z], [12, BIZ.padlo, z], VONAL_RETEG.padlo, VONAL_SZIN.tinta + sajat, z === 4 ? 0.7 : 0.5)

  const dur = 0.25
  const ora = (pl: number): number => (1 + dur) * sm(0.03, 0.65, pl)
  const csoportok = new Float32Array(CSOPORT_MAX * 4)
  for (let i = 0; i < CSOPORT_MAX; i++) csoportok[i * 4 + 3] = 1
  const tan = Math.tan(BIZ.fov / 2)
  const szel = doboz.x1 - doboz.x0
  const poz = (pl: number, asp: number): { eye: V3; tgt: V3 } => {
    const e = sm(0, 0.7, pl)
    // the final distance fits the line (with margin) into the screen's width, whatever its shape; the camera starts further back, higher and to one side, and settles in front of the line
    const vege = Math.max(9, (szel * 0.5) / (0.84 * tan * Math.max(asp, 0.3)))
    const tgt: V3 = [0, -0.1, 0]
    return { eye: [tgt[0] + 4.5 * (1 - e), tgt[1] + 0.4 + 2.2 * (1 - e), vege * (1 + 0.9 * (1 - e))], tgt }
  }
  return {
    id: 'bizalom',
    csomopontok: n,
    reszek,
    kijarat,
    doboz,
    csomoSarkok: (i) => {
      if (kijarat && i === n) {
        const x = x1 + TOVABB_X
        return [[x - CSOMO_FEL, -0.3, 0], [x + CSOMO_FEL, -0.3, 0], [x + CSOMO_FEL, BIZ.tick, 0], [x - CSOMO_FEL, BIZ.tick, 0]]
      }
      if (kijarat && i === kilep) {
        const x = x1 + KIJARAT.vege
        return [[x - CSOMO_FEL, -KIJARAT.le - KIJARAT.sav, 0], [x + CSOMO_FEL, -KIJARAT.le - KIJARAT.sav, 0], [x + CSOMO_FEL, -KIJARAT.le + KIJARAT.sav, 0], [x - CSOMO_FEL, -KIJARAT.le + KIJARAT.sav, 0]]
      }
      const x = csomopontX(i, n)
      return [[x - CSOMO_FEL, -BIZ.tick, 0], [x + CSOMO_FEL, -BIZ.tick, 0], [x + CSOMO_FEL, BIZ.tick, 0], [x - CSOMO_FEL, BIZ.tick, 0]]
    },
    csomoHorgony: (i) => (kijarat && i === n ? [x1 + TOVABB_X, BIZ.tick, 0] : kijarat && i === kilep ? [x1 + KIJARAT.vege, -KIJARAT.le + KIJARAT.sav, 0] : [csomopontX(i, n), BIZ.tick, 0]),
    celok,
    vonalak: vonalak.epit(),
    feliratok: [],
    resz: 0.35,
    padlo: BIZ.padlo,
    padloSzel: 12,
    // the particles travel along the line, from the left (the way the steps read)
    erkezes: normalize([1, 0.08, 0.3]),
    tavolsag: 26,
    szoras: 3.2,
    idotartam: dur,
    ero: 0.5,
    poz(pl, asp) {
      const { eye, tgt } = poz(pl, asp)
      return { eye, tgt, fov: BIZ.fov, forma: korl(ora(pl) / (1 + dur), 0, 1) }
    },
    ora,
    csoportok: () => csoportok,
    minta: () => null,
    feny: () => null,
    padloFeny: () => null,
  }
}

function normalize(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
