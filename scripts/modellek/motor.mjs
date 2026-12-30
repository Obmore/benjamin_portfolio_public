// The machine of the bolder home page: an electric motor on two feet, our own geometry (scripts/modellek/alak.mjs), no source model and no licence to credit.
// Units: metres, y up, +z towards the viewer, the shaft along +x. `bordak`: the outer faces of the cooling ribs that can face the viewer, from the lowest up: the page fills them as a gauge.
import { Alak, mozgat, sorban, forgZ, forgX, hengerX, tomb } from './alak.mjs'

const CY = 0.098 // the shaft's height
const R = 0.066 // the housing
const RB = 0.078 // the ribs' outer edge
const X0 = -0.092
const X1 = 0.092
const DB = 26 // ribs around the housing
const FEL = 0.055 // half of a rib's angle, rad

export function motor() {
  const a = new Alak()
  a.hozzaad(hengerX(X0, CY, 0, R, X1 - X0, 52))
  const bordak = []
  for (let k = 0; k < DB; k++) {
    const fi = (k / DB) * 2 * Math.PI + Math.PI / DB
    // none under the terminal box and between the feet
    if (Math.sin(fi) > 0.93 || Math.sin(fi) < -0.75) continue
    const p = (x, r, f) => [x, CY + r * Math.sin(f), r * Math.cos(f)]
    const b = new Alak()
    const [e, f] = [fi - FEL, fi + FEL]
    const n = [0, Math.sin(fi), Math.cos(fi)]
    const [x0, x1] = [X0 + 0.004, X1 - 0.004]
    b.negyszog(p(x0, RB, e), p(x1, RB, e), p(x1, RB, f), p(x0, RB, f), n)
    b.negyszog(p(x0, R - 0.002, e), p(x1, R - 0.002, e), p(x1, RB, e), p(x0, RB, e), [0, -Math.cos(fi), Math.sin(fi)])
    b.negyszog(p(x0, R - 0.002, f), p(x1, R - 0.002, f), p(x1, RB, f), p(x0, RB, f), [0, Math.cos(fi), -Math.sin(fi)])
    b.negyszog(p(x0, R - 0.002, e), p(x0, RB, e), p(x0, RB, f), p(x0, R - 0.002, f), [-1, 0, 0])
    b.negyszog(p(x1, R - 0.002, e), p(x1, RB, e), p(x1, RB, f), p(x1, R - 0.002, f), [1, 0, 0])
    a.hozzaad(b)
    bordak.push({ fi, n, sarok: [p(x0, RB, e), p(x1, RB, e), p(x1, RB, f), p(x0, RB, f)] })
  }
  // the drive end: flange, bearing cap, shaft with its key
  a.hozzaad(hengerX(X1, CY, 0, 0.081, 0.013, 44))
  a.hozzaad(hengerX(X1 + 0.013, CY, 0, 0.05, 0.009, 36))
  a.hozzaad(hengerX(X1 + 0.022, CY, 0, 0.024, 0.005, 28))
  a.hozzaad(hengerX(X1 + 0.027, CY, 0, 0.0135, 0.05, 24))
  a.hozzaad(tomb(X1 + 0.055, CY + 0.011, 0, 0.03, 0.005, 0.006, 0.001, 1))
  for (let k = 0; k < 4; k++) { const f = Math.PI / 4 + (k * Math.PI) / 2; a.hozzaad(hengerX(X1 + 0.013, CY + 0.066 * Math.sin(f), 0.066 * Math.cos(f), 0.006, 0.005, 10)) }
  // the far end: flange and the fan's cover with its grille
  a.hozzaad(hengerX(X0 - 0.011, CY, 0, 0.081, 0.011, 44))
  a.hozzaad(hengerX(X0 - 0.053, CY, 0, 0.074, 0.042, 44))
  for (const r of [0.056, 0.038, 0.02]) a.hozzaad(hengerX(X0 - 0.055, CY, 0, r, 0.002, 36))
  // the feet
  for (const x of [-0.06, 0.06]) for (const z of [-0.055, 0.055]) {
    a.hozzaad(tomb(x, 0, z * 1.12, 0.044, 0.012, 0.05, 0.004, 2))
    a.hozzaad(tomb(x, 0.012, z * 0.92, 0.034, 0.034, 0.018, 0.002, 1))
    a.henger(x, 0.012, z * 1.38, 0.006, 0.004, 10)
  }
  // the terminal box with its lid and cable gland, the lifting eye
  a.hozzaad(tomb(-0.018, CY + 0.06, 0, 0.082, 0.036, 0.07, 0.005, 2))
  a.hozzaad(tomb(-0.018, CY + 0.096, 0, 0.088, 0.008, 0.076, 0.005, 2))
  a.hozzaad(new Alak().gyuru(0.0125, 0.0035, 18, 8).alakit(sorban(forgX(0), mozgat([0.062, CY + 0.086, 0]))))
  a.hozzaad(new Alak().henger(0, 0, 0, 0.0085, 0.018, 16).alakit(sorban(forgX(90), mozgat([-0.018, CY + 0.078, 0.035]))))
  void forgZ
  // the temperature sensor on the drive end's flange, on the viewer's side: a block with its gland, where the cable starts. Below the shaft, so the cable crosses nothing
  a.hozzaad(tomb(X1 + 0.015, CY - 0.026, 0.086, 0.026, 0.04, 0.022, 0.003, 2))
  a.henger(X1 + 0.015, CY - 0.034, 0.086, 0.0085, 0.008, 6)
  a.henger(X1 + 0.015, CY - 0.045, 0.086, 0.006, 0.012, 14)
  return { p: Float64Array.from(a.p), i: Uint32Array.from(a.i), bordak, erzekelo: [X1 + 0.015, CY - 0.045, 0.086] }
}
