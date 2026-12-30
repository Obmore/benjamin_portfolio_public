// The small unit between the machine and the laptop on the home page's drawing: a box on the machine room's wall rail, with the program that reads and checks the machine's messages. Our own geometry
// (scripts/modellek/alak.mjs), no source model and no licence to credit. Units: metres, y up, +z towards the viewer. The brand's OB stands on its front (src/site/asztal/sor.ts draws it there).
import { Alak, mozgat, sorban, forgX, hengerX, tomb } from './alak.mjs'

const SZ = 0.13, M = 0.092, MELY = 0.05, Y0 = 0.012

export function egyseg() {
  const a = new Alak()
  a.hozzaad(tomb(0, Y0, 0, SZ, M, MELY, 0.006, 3))
  // the lid on the front, with a screw in each corner of the box
  a.hozzaad(tomb(0, Y0 + 0.011, MELY / 2 + 0.002, SZ - 0.034, M - 0.022, 0.006, 0.003, 2))
  for (const x of [-1, 1]) for (const y of [0.0095, M - 0.0095]) a.hozzaad(new Alak().henger(0, 0, 0, 0.0036, 0.002, 12).alakit(sorban(forgX(90), mozgat([x * (SZ / 2 - 0.0095), Y0 + y, MELY / 2]))))
  // the feet
  for (const x of [-0.045, 0.045]) a.hozzaad(tomb(x, 0, 0, 0.022, 0.013, MELY + 0.014, 0.002, 1))
  // a cable gland on both sides: a nut and a cap
  const KY = Y0 + 0.032
  for (const o of [-1, 1]) {
    a.hozzaad(hengerX(o < 0 ? -SZ / 2 - 0.008 : SZ / 2, KY, 0.004, 0.0125, 0.008, 6))
    a.hozzaad(hengerX(o < 0 ? -SZ / 2 - 0.02 : SZ / 2 + 0.008, KY, 0.004, 0.0092, 0.012, 16))
  }
  const elol = MELY / 2 + 0.008
  const [bx, by] = [(SZ - 0.046) / 2, Y0 + 0.017]
  return {
    p: Float64Array.from(a.p), i: Uint32Array.from(a.i),
    be: [-SZ / 2 - 0.02, KY, 0.004], ki: [SZ / 2 + 0.02, KY, 0.004],
    /** The lid's face: its top left, top right and bottom left corner. */
    lap: [[-bx, by + M - 0.034, elol], [bx, by + M - 0.034, elol], [-bx, by, elol]],
  }
}
