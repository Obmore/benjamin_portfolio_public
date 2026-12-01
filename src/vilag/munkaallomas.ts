// The works station ("A munkák a világban", owner decision 2026-12-01): the works stand on a stage floor in a row, each as a screen drawn from its own real picture (the block means of
// src/content/munka-mintak.ts, the same measurement as the Honlap picture). Scrolling walks the camera from screen to screen; at each one the screen steps forward and peels into its layers
// (the screen itself, the rules behind it, the data behind those), the way the works pages explain a work. Pure: no DOM, no GL. Nothing imports it yet: the wiring PR adds it to the route and
// hangs the words (title, sentence, "Próbálja ki") on the screens through the label layer, so this file draws no text at all.
// What carries meaning: the number of the screens, their order (the home page's controller order), and each screen's layout, which is its real picture's block means (a block is drawn when it stands
// out from the picture's background; brighter when it stands out more, in the hot pen when the picture's own colour there is saturated, e.g. a button). What is dressing: the two layer frames and their
// contents (rows and a grid that say nothing: they are what rules and data look like), the light, the path and the floor.
import { CSOPORT_MAX, VONAL_RETEG, VONAL_SZIN, VonalEpito, type Cel, type KepzesAdat } from './cel.ts'
import { kepre } from './jatek.ts'
import { korl, kevP, sm, type V3 } from './matek.ts'

/**
 * The station's sizes: a screen's width (its height follows the picture's grid), the gap between screen centres, how far a screen's bottom floats above the floor, how far the row bows back
 * (z = -iv * k^2 from the middle), the path line's z, the gap in depth between two layers when a screen is peeled and how far each layer fans out to the right and up, how far the peeled
 * screen steps forward, and the camera's field of view.
 */
export const ALLOMAS = { sz: 4, kozt: 5.2, emel: 0.7, iv: 0.3, ut: 1.6, reteg: 1.6, legyezoX: 1.1, legyezoY: 0.5, elore: 0.6, fov: (44 * Math.PI) / 180 } as const
/** At most this many screens: one group each, and the two layer groups and the floor group take the rest of the shader's groups. */
export const KEPERNYO_MAX = CSOPORT_MAX - 3
/** The groups of the peeled layers (the rules, the data) and of the floor. */
export const RETEG_CSOPORT = { szabaly: CSOPORT_MAX - 3, adat: CSOPORT_MAX - 2, padlo: CSOPORT_MAX - 1 } as const
/** A block is drawn when its luminance stands this far (linear light) from its picture's background; at `TELIT` and above it is drawn at full gain. */
export const KUSZOB = 0.05
export const TELIT = 0.5
/** A block is drawn in the hot pen when its colour is at least this saturated (HSV saturation of the stored bytes) and stands at least `HOT_KUSZOB` from the background. */
export const HOT_TELITETTSEG = 0.35
export const HOT_KUSZOB = 0.08
/** Where the walk along the screens starts and ends on the scene's progress (the first screen is reached at `SETA.a`, the last at `SETA.b`). */
export const SETA = { a: 0.3, b: 0.9 } as const

/** A work's picture as the station gets it: the grid of block means as RGB bytes (`oszlop` x `sor` triples, row-major from the top), as `munkaRGB` gives them. */
export interface MunkaKepRacs {
  id: string
  oszlop: number
  sor: number
  rgb: Uint8Array
}

export interface Kepernyo {
  id: string
  /** The centre of the screen's bottom edge on the stage (before any group movement), and the screen's size. */
  x: number
  z: number
  sz: number
  mag: number
  /** How many blocks of the picture are drawn (the rest is its background). */
  blokkok: number
}

export interface MunkaAllomasAdat extends KepzesAdat {
  kepernyok: readonly Kepernyo[]
  /** The screen the camera is at, at progress `pl`: a real number from 0 to the last index, resting on each whole number for a while (the walk stops at every screen). */
  fokusz(pl: number): number
  /** How far the screen being looked at is peeled into its layers at `pl` (0 closed, 1 fully apart). */
  szet(pl: number): number
  /** The progress at which the camera rests at screen `k` with it fully peeled (where a click on that screen scrolls the route to). */
  plFokusz(k: number): number
  /** The four world corners of screen `k` at `pl` (bottom left, bottom right, top right, top left), its group's movement included: the label layer's box and the hit test use them. */
  sarkok(k: number, pl: number): V3[]
  /** The four world corners of a peeled layer at `pl` (1 the rules, 2 the data; 0 is the screen being looked at itself), or null when no screen is peeled. */
  retegSarkok(reteg: 0 | 1 | 2, pl: number): V3[] | null
  /** The world point a label of screen `k` points at: the middle of its top edge, at `pl`. */
  horgony(k: number, pl: number): V3
}

const lin = (b: number): number => {
  const c = b / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** The luminance of a stored block (linear light, Rec. 709 weights) and the saturation of its bytes. */
function blokk(rgb: Uint8Array, i: number): { l: number; s: number } {
  const r = rgb[i * 3]
  const g = rgb[i * 3 + 1]
  const b = rgb[i * 3 + 2]
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  return { l: 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b), s: mx === 0 ? 0 : (mx - mn) / mx }
}

/** The background of a picture: the median luminance of its blocks (the colour most of the picture is). */
export function hatterFenyesseg(k: MunkaKepRacs): number {
  const n = k.oszlop * k.sor
  const l: number[] = []
  for (let i = 0; i < n; i++) l.push(blokk(k.rgb, i).l)
  l.sort((a, b) => a - b)
  return n % 2 ? l[(n - 1) / 2] : (l[n / 2 - 1] + l[n / 2]) / 2
}

/** What each block of a picture is on the screen: null for background, otherwise its gain (0..1) and whether it is in the hot pen. */
export function blokkJelek(k: MunkaKepRacs): ({ gain: number; hot: boolean } | null)[] {
  if (k.rgb.length !== k.oszlop * k.sor * 3) throw new Error(`munkaallomas: ${k.id} has ${k.rgb.length} bytes, expected ${k.oszlop * k.sor * 3}`)
  const hatter = hatterFenyesseg(k)
  const ki: ({ gain: number; hot: boolean } | null)[] = []
  for (let i = 0; i < k.oszlop * k.sor; i++) {
    const { l, s } = blokk(k.rgb, i)
    const c = Math.abs(l - hatter)
    ki.push(c < KUSZOB ? null : { gain: 0.35 + 0.65 * korl((c - KUSZOB) / (TELIT - KUSZOB), 0, 1), hot: s >= HOT_TELITETTSEG && c >= HOT_KUSZOB })
  }
  return ki
}

const normal = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

export function munkaAllomasAdat(kepek: readonly MunkaKepRacs[]): MunkaAllomasAdat {
  const S = kepek.length
  if (S < 1 || S > KEPERNYO_MAX) throw new Error(`munkaallomas: ${S} screens, the station holds 1 to ${KEPERNYO_MAX}`)
  const kozep = (S - 1) / 2
  const celok: Cel[] = []
  const vonalak = new VonalEpito()
  const kepernyok: Kepernyo[] = []
  const cs7 = RETEG_CSOPORT.padlo

  kepek.forEach((kep, k) => {
    const sz = ALLOMAS.sz
    const mag = (sz * kep.sor) / kep.oszlop
    const x = (k - kozep) * ALLOMAS.kozt
    const z = -ALLOMAS.iv * (k - kozep) * (k - kozep)
    const bw = sz / kep.oszlop
    const bh = mag / kep.sor
    const bal = x - sz / 2
    const teto = ALLOMAS.emel + mag
    const jelek = blokkJelek(kep)
    let blokkok = 0
    // each row of the picture, left to right: a run of drawn blocks of the same pen and a similar gain becomes one segment (its particles spread along it), the rows painting from the top down
    for (let r = 0; r < kep.sor; r++) {
      const kes = 0.12 * k + 0.3 * (r / kep.sor)
      let c = 0
      while (c < kep.oszlop) {
        const j = jelek[r * kep.oszlop + c]
        if (!j) {
          c++
          continue
        }
        let v = c + 1
        let gain = j.gain
        while (v < kep.oszlop) {
          const m = jelek[r * kep.oszlop + v]
          if (!m || m.hot !== j.hot || Math.abs(m.gain - j.gain) > 0.2) break
          gain += m.gain
          v++
        }
        const n = v - c
        blokkok += n
        celok.push({
          a: [bal + (c + 0.5) * bw, teto - (r + 0.5) * bh, z],
          d: [(n - 1) * bw, 0, 0],
          gain: gain / n,
          kes,
          hot: j.hot ? 0.8 : 0.12,
          meret: 0.6,
          folyas: 0.02,
          szoras: 0.45 * bw,
          csoport: k,
          ismet: n,
        })
        c = v
      }
    }
    // the screen's frame moves with its group; its foot is a stop on the path in front of it, joined to it by a guide
    const sarok: V3[] = [
      [bal, ALLOMAS.emel, z],
      [bal + sz, ALLOMAS.emel, z],
      [bal + sz, teto, z],
      [bal, teto, z],
    ]
    vonalak.vonal([...sarok, sarok[0]], VONAL_RETEG.keret, VONAL_SZIN.toll + 4 * k, () => 0.9)
    vonalak.seg([x, 0, z], [x, 0, ALLOMAS.ut], VONAL_RETEG.vezeto, VONAL_SZIN.toll + 4 * cs7, 0.35, 0.8)
    celok.push({ a: [x, 0, ALLOMAS.ut], gain: 1, kes: 0.12 * k + 0.15, hot: 0.6, meret: 0.9, gyuru: true, csoport: cs7 })
    kepernyok.push({ id: kep.id, x, z, sz, mag, blokkok })
  })

  // the two layers a screen peels into, built once at the stage's origin (screen-sized) and moved to the screen being looked at by their groups: the rules (rows of a condition and a result, in the
  // hot pen) and the data (a grid of cells, in the data pen)
  const { sz } = ALLOMAS
  const mag0 = kepernyok[0].mag
  const lb = -sz / 2
  const lt = ALLOMAS.emel + mag0
  const retegKeret = (cs: number, szin: number): void => {
    const s: V3[] = [
      [lb, ALLOMAS.emel, 0],
      [lb + sz, ALLOMAS.emel, 0],
      [lb + sz, lt, 0],
      [lb, lt, 0],
    ]
    vonalak.vonal([...s, s[0]], VONAL_RETEG.keret, szin + 4 * cs, () => 0.8)
  }
  retegKeret(RETEG_CSOPORT.szabaly, VONAL_SZIN.forro)
  retegKeret(RETEG_CSOPORT.adat, VONAL_SZIN.toll)
  for (let i = 0; i < 5; i++) {
    const y = lt - 0.45 - i * ((mag0 - 0.7) / 4)
    const kes = 0.6 + 0.04 * i
    celok.push({ a: [lb + 0.35, y, 0], d: [sz * 0.32, 0, 0], gain: 0.8, kes, hot: 0.85, meret: 0.6, folyas: 0.06, szoras: 0.03, csoport: RETEG_CSOPORT.szabaly, ismet: 4 })
    celok.push({ a: [lb + sz * 0.55, y, 0], d: [sz * (0.18 + 0.06 * (i % 3)), 0, 0], gain: 0.8, kes: kes + 0.02, hot: 0.85, meret: 0.6, folyas: 0.06, szoras: 0.03, csoport: RETEG_CSOPORT.szabaly, ismet: 3 })
  }
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 8; c++) {
      celok.push({ a: [lb + 0.35 + c * ((sz - 0.7) / 7), lt - 0.4 - r * ((mag0 - 0.8) / 4), 0], gain: 0.9, kes: 0.6 + 0.01 * (r * 8 + c), hot: 0.1, meret: 0.8, szoras: 0.03, csoport: RETEG_CSOPORT.adat })
    }
  }

  // the path along the screens' feet and the stage floor (rails along the depth, rungs across), in the floor's group so the movement of a screen never moves them
  const xa = kepernyok[0].x - sz / 2 - 1.2
  const xb = kepernyok[S - 1].x + sz / 2 + 1.2
  vonalak.seg([xa, 0, ALLOMAS.ut], [xb, 0, ALLOMAS.ut], VONAL_RETEG.szal, VONAL_SZIN.toll + 4 * cs7, 0.8)
  for (let x = Math.ceil(xa / 3) * 3; x <= xb; x += 3) vonalak.seg([x, 0, 4], [x, 0, -9], VONAL_RETEG.padlo, VONAL_SZIN.tinta + 4 * cs7, 0.5)
  for (let z = 4; z >= -9; z -= 2) vonalak.seg([xa - 1.5, 0, z], [xb + 1.5, 0, z], VONAL_RETEG.padlo, VONAL_SZIN.tinta + 4 * cs7, z === 4 ? 0.7 : 0.3)

  // the walk: a staircase over the screens, resting on each (a quarter of each step on either side of a screen), moving between them in the middle half of the step
  const fokusz = (pl: number): number => {
    if (S === 1) return 0
    const u = (S - 1) * korl((pl - SETA.a) / (SETA.b - SETA.a), 0, 1)
    const k0 = Math.min(Math.floor(u), S - 2)
    return k0 + sm(0.25, 0.75, u - k0)
  }
  const plFokusz = (k: number): number => (S === 1 ? SETA.a : SETA.a + ((SETA.b - SETA.a) * korl(Math.round(k), 0, S - 1)) / (S - 1))
  const szet = (pl: number): number => {
    const f = fokusz(pl)
    return (1 - sm(0.02, 0.3, Math.abs(f - Math.round(f)))) * sm(SETA.a - 0.08, SETA.a, pl)
  }
  /** The stage point under the camera at `f` (between two screens: on the line between them). */
  const hely = (f: number): { x: number; z: number } => {
    const k0 = korl(Math.floor(f), 0, S - 1)
    const k1 = korl(k0 + 1, 0, S - 1)
    const t = f - k0
    return { x: kepernyok[k0].x + (kepernyok[k1].x - kepernyok[k0].x) * t, z: kepernyok[k0].z + (kepernyok[k1].z - kepernyok[k0].z) * t }
  }
  const halvany = (f: number, k: number): number => 0.45 + 0.55 * Math.exp(-((f - k) * (f - k)) / (2 * 0.45 * 0.45))
  /** Each group's movement at `pl`: dx, dy, dz, alpha. */
  const csoportok = (pl: number): Float32Array => {
    const o = new Float32Array(CSOPORT_MAX * 4)
    for (let i = 0; i < CSOPORT_MAX; i++) o[i * 4 + 3] = 1
    const f = fokusz(pl)
    const s = szet(pl)
    const kk = korl(Math.round(f), 0, S - 1)
    for (let k = 0; k < S; k++) {
      o[k * 4 + 2] = k === kk ? ALLOMAS.elore * s : 0
      // the others dim further while a screen is peeled: its words go beside it, over them
      o[k * 4 + 3] = k === kk ? halvany(f, k) : halvany(f, k) * (1 - 0.45 * s)
    }
    const e = kepernyok[kk]
    for (const [i, cs] of [RETEG_CSOPORT.szabaly, RETEG_CSOPORT.adat].entries()) {
      const lepes = i + 1
      o[cs * 4] = e.x + ALLOMAS.legyezoX * s * lepes
      o[cs * 4 + 1] = ALLOMAS.legyezoY * s * lepes
      o[cs * 4 + 2] = e.z + ALLOMAS.elore * s - ALLOMAS.reteg * s * lepes
      o[cs * 4 + 3] = s
    }
    for (let k = S; k < RETEG_CSOPORT.szabaly; k++) o[k * 4 + 3] = 0
    return o
  }
  const eltol = (p: V3, g: Float32Array, cs: number): V3 => [p[0] + g[cs * 4], p[1] + g[cs * 4 + 1], p[2] + g[cs * 4 + 2]]
  const sarkok = (k: number, pl: number): V3[] => {
    const i = korl(Math.round(k), 0, S - 1)
    const e = kepernyok[i]
    const g = csoportok(pl)
    const b = e.x - e.sz / 2
    const s: V3[] = [
      [b, ALLOMAS.emel, e.z],
      [b + e.sz, ALLOMAS.emel, e.z],
      [b + e.sz, ALLOMAS.emel + e.mag, e.z],
      [b, ALLOMAS.emel + e.mag, e.z],
    ]
    return s.map((p) => eltol(p, g, i))
  }
  const retegSarkok = (reteg: 0 | 1 | 2, pl: number): V3[] | null => {
    if (szet(pl) <= 0) return null
    if (reteg === 0) return sarkok(Math.round(fokusz(pl)), pl)
    const g = csoportok(pl)
    const cs = reteg === 1 ? RETEG_CSOPORT.szabaly : RETEG_CSOPORT.adat
    const s: V3[] = [
      [lb, ALLOMAS.emel, 0],
      [lb + sz, ALLOMAS.emel, 0],
      [lb + sz, lt, 0],
      [lb, lt, 0],
    ]
    return s.map((p) => eltol(p, g, cs))
  }
  const horgony = (k: number, pl: number): V3 => {
    const s = sarkok(k, pl)
    return [(s[2][0] + s[3][0]) / 2, s[2][1], s[2][2]]
  }

  const dur = 0.35
  const ora = (pl: number): number => (1 + dur) * sm(0.02, 0.3, pl)
  const tan = Math.tan(ALLOMAS.fov / 2)
  const poz = (pl: number, asp: number): { eye: V3; tgt: V3 } => {
    const a = Math.max(asp, 0.3)
    const w = sm(0.02, SETA.a, pl)
    const f = fokusz(pl)
    const h = hely(f)
    const kozepY = ALLOMAS.emel + kepernyok[0].mag / 2
    // the overview: the whole row (a narrow screen stands back only so far: it sees the middle of the row, and the walk shows the rest)
    const felSzeles = (S - 1) * ALLOMAS.kozt * 0.5 + sz / 2 + 0.8
    const tavAll = Math.min(40, Math.max(14, felSzeles / (tan * a) + 2))
    // at a screen: the screen and its two layers fanned out to the upper right (the composition). A wide screen keeps the composition in its right part and leaves the left free for the work's
    // words (the label layer puts them on the side with more room); a narrow one centres it and leaves the room above and below. Either way it fits the width and the height.
    const mag = kepernyok[0].mag
    const kompX = ALLOMAS.legyezoX // the composition's centre right of the screen's centre
    const kompSz = sz / 2 + ALLOMAS.legyezoX // its half width
    const kompY = ALLOMAS.emel + (mag + 2 * ALLOMAS.legyezoY) / 2
    const kompMag = mag / 2 + ALLOMAS.legyezoY
    const q = sm(0.9, 1.3, a)
    const hv = kompSz / (0.9 - 0.4 * q) // the half width the canvas shows at the composition
    const tavEgy = Math.max(hv / (tan * a), (kompMag + 0.9) / tan) + ALLOMAS.reteg
    const X = h.x + kompX - 0.4 * q * hv
    const eyeA: V3 = [0, 3.6, tavAll]
    const tgtA: V3 = [0, kozepY, -0.6]
    const eyeB: V3 = [X + 0.9, kompY + 1.0, h.z + tavEgy]
    const tgtB: V3 = [X, kompY, h.z - ALLOMAS.reteg]
    return { eye: kevP(eyeA, eyeB, w), tgt: kevP(tgtA, tgtB, w) }
  }

  return {
    id: 'munkak',
    kepernyok,
    fokusz,
    szet,
    plFokusz,
    sarkok,
    retegSarkok,
    horgony,
    celok,
    vonalak: vonalak.epit(),
    feliratok: [],
    resz: 0.5,
    padlo: 0,
    padloSzel: xb + 3,
    erkezes: normal([0.25, -0.3, 0.92]),
    tavolsag: 22,
    szoras: 4,
    idotartam: dur,
    ero: 1,
    poz(pl, asp) {
      const { eye, tgt } = poz(pl, asp)
      return { eye, tgt, fov: ALLOMAS.fov, forma: 0.7 * korl(ora(pl) / (1 + dur), 0, 1) }
    },
    ora,
    csoportok,
    minta: (pl) => korl(Math.round(fokusz(pl)), 0, S - 1),
    ertek: (pl) => (S <= 1 ? 0.5 : korl(fokusz(pl) / (S - 1), 0, 1)),
    feny(pl) {
      const h = hely(fokusz(pl))
      return [h.x, 7, h.z - 3]
    },
    padloFeny(pl) {
      const h = hely(fokusz(pl))
      return { pont: [h.x, 0, ALLOMAS.ut + 0.6], ero: 2.5 * sm(0.2, SETA.a, pl) }
    },
  }
}

/** Is the screen point (x, y) on a projected quad (four corners in order)? */
function negyszogben(q: readonly { x: number; y: number }[], x: number, y: number): boolean {
  let elojel = 0
  for (let i = 0; i < 4; i++) {
    const a = q[i]
    const b = q[(i + 1) % 4]
    const k = (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)
    if (k === 0) continue
    const e = Math.sign(k)
    if (elojel === 0) elojel = e
    else if (e !== elojel) return false
  }
  return true
}

/**
 * The screen of the station under the screen point (x, y) (CSS px from the canvas' top left, the canvas `sw` x `sh`) at progress `pl`, or null. Overlapping screens: the one nearest the camera.
 * A screen with a corner behind the camera is never hit.
 */
export function munkaTalalat(A: MunkaAllomasAdat, vp: Float32Array, sw: number, sh: number, pl: number, x: number, y: number): number | null {
  let legjobb: number | null = null
  let legkozelebb = Infinity
  for (let k = 0; k < A.kepernyok.length; k++) {
    const s = A.sarkok(k, pl)
    const q = s.map((p) => kepre(vp, p, sw, sh))
    if (q.some((p) => p === null)) continue
    if (!negyszogben(q as { x: number; y: number }[], x, y)) continue
    const c = s.reduce((acc, p) => acc + (vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]), 0) / 4
    if (c < legkozelebb) {
      legkozelebb = c
      legjobb = k
    }
  }
  return legjobb
}
