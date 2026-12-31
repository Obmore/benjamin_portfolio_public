// The cable between the two machines: one shape for the 3D scene (src/vilag/index.ts) and the line drawing (scripts/modellek/rajz-epit.mjs), so that the two cannot drift apart.
// It runs as a real cable does: straight out of the laptop's side with its plug, down onto the desk, in a loose bend across it, up to the plotter's USB socket and straight in.
// Until 2026-12-30 it was a stretched line from the hinge's corner to the desk beside the plotter's foot (the owner: "A kábelek furák szerintem picit").
// Plain numbers and no imports: node reads this file too. Metres, y up.

type Pont3 = [number, number, number]
/** Where a machine's socket is: a point on its side, and the way straight out of it on the desk (x, z; a unit vector). */
export interface Csatlakozo {
  hely: Pont3
  ki: [number, number]
}

/** The cable's half thickness: how high its middle lies on the desk. */
const FEKSZIK = 0.0028
/** The two plugs: length out of the side, width, height; and the thin neck behind each. */
const DUGO = {
  laptop: { l: 0.02, sz: 0.013, m: 0.0076, nyak: 0.009 },
  gep: { l: 0.024, sz: 0.0145, m: 0.0105, nyak: 0.011 },
}
/** How far the cable keeps the plug's direction before it bends: the longer, the looser. */
const FOG = { laptop: 0.125, gep: 0.14 }
/** The length over which it comes down from the laptop's socket, and goes up to the plotter's. */
const LEJT = { laptop: 0.05, gep: 0.07 }

/**
 * The two sockets from the model's own anchors. The laptop's anchor stands at the hinge's corner: the socket is 4.5 cm nearer, at the ports on the laptop's side; the plotter's stands on the desk under
 * the USB socket of its base. `fordul`: the machine's turn on the desk (radians, about y).
 */
export function csatlakozok(laptop: Pont3, laptopFordul: number, gep: Pont3, gepFordul: number): [Csatlakozo, Csatlakozo] {
  const [lx, lz] = [Math.cos(laptopFordul), -Math.sin(laptopFordul)]
  const [gx, gz] = [-Math.cos(gepFordul), Math.sin(gepFordul)]
  return [
    { hely: [laptop[0] - lz * 0.045, 0.0085, laptop[2] + lx * 0.045], ki: [lx, lz] },
    { hely: [gep[0], 0.0195, gep[2]], ki: [gx, gz] },
  ]
}

const sima = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

/** The cable's middle line from socket to socket, `db` + 1 points at even steps along its length. */
export function kabelIv(a: Csatlakozo, d: Csatlakozo, db = 96): Pont3[] {
  const [la, ld] = [DUGO.laptop.l + DUGO.laptop.nyak, DUGO.gep.l + DUGO.gep.nyak]
  const p1 = [a.hely[0] + a.ki[0] * la, a.hely[2] + a.ki[1] * la]
  const p2 = [d.hely[0] + d.ki[0] * ld, d.hely[2] + d.ki[1] * ld]
  const f1 = [p1[0] + a.ki[0] * FOG.laptop, p1[1] + a.ki[1] * FOG.laptop]
  const f2 = [p2[0] + d.ki[0] * FOG.gep, p2[1] + d.ki[1] * FOG.gep]
  // on the desk, seen from above: straight, one cubic bend, straight
  const N = 400
  const fent: [number, number][] = [[a.hely[0], a.hely[2]]]
  for (let i = 0; i <= N; i++) {
    const t = i / N, s = 1 - t
    const [b0, b1, b2, b3] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]
    fent.push([b0 * p1[0] + b1 * f1[0] + b2 * f2[0] + b3 * p2[0], b0 * p1[1] + b1 * f1[1] + b2 * f2[1] + b3 * p2[1]])
  }
  fent.push([d.hely[0], d.hely[2]])
  const ut = [0]
  for (let i = 1; i < fent.length; i++) ut.push(ut[i - 1] + Math.hypot(fent[i][0] - fent[i - 1][0], fent[i][1] - fent[i - 1][1]))
  const hossz = ut[ut.length - 1]
  const ki: Pont3[] = []
  let j = 0
  for (let i = 0; i <= db; i++) {
    const h = (hossz * i) / db
    while (j < ut.length - 2 && ut[j + 1] < h) j++
    const k = (h - ut[j]) / (ut[j + 1] - ut[j] || 1)
    // it keeps the socket's height along the plug, then settles on the desk
    const y = FEKSZIK + (a.hely[1] - FEKSZIK) * (1 - sima((h - la) / LEJT.laptop)) + (d.hely[1] - FEKSZIK) * (1 - sima((hossz - h - ld) / LEJT.gep))
    ki.push([fent[j][0] + (fent[j + 1][0] - fent[j][0]) * k, y, fent[j][1] + (fent[j + 1][1] - fent[j][1]) * k])
  }
  return ki
}

/** A plug's body: its eight corners, first the four at the machine's side, then the four outer ones (each: low left, low right, high right, high left). */
export function dugoSarkok(c: Csatlakozo, gep: keyof typeof DUGO): Pont3[] {
  const { l, sz, m } = DUGO[gep]
  const [kx, kz] = c.ki
  const ki: Pont3[] = []
  for (const [t, k] of [[0, 1], [l, 0.82]] as const) {
    for (const [o, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      ki.push([c.hely[0] + kx * t - kz * ((o * sz) / 2) * k, c.hely[1] + ((f * m) / 2) * k, c.hely[2] + kz * t + kx * ((o * sz) / 2) * k])
    }
  }
  return ki
}

/** How much of a machine's lift a point of the cable follows (`u`: its place on the cable, 0 at the laptop, 1 at the plotter): the plug rises with its machine, the middle stays on the desk. */
export const kabelKoveti = (u: number): [number, number] => [1 - sima((u - 0.06) / 0.2), 1 - sima((1 - u - 0.07) / 0.2)]
