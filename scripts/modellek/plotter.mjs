// The engineering part's object on the home page's 3D workbench: an arm pen plotter that draws a small software system plan (machine -> data -> screen) on an A4 sheet.
// Owner pick 2026-12-17 ("Karos tollplotter"), after the handheld scope, the oscilloscope and the QR machine were turned down. Our own geometry (scripts/modellek/alak.mjs): no source model,
// no licence to credit. The sheet is the part's "screen": a flat quad on the desk that the scene draws as a real picture (scripts/modellek/forras/kepek/lapterv.webp, made by
// scripts/modellek/lapterv.mjs).
//
// Units: metres, y up, +z towards the viewer. The parts move in the scene (src/vilag/index.ts, the pen's draw and its dip), so the plotter is four meshes:
//   g_test  the base with the Y motor, the saddle with the X motor (still)
//   g_szan  the arm with the pen carriage on its tip end: plate, wheels, servo, clamp (the whole arm slides through the saddle, x)
//   g_toll  the pen (moves with the carriage, and up and down through the clamp)
//   g_lap   the sheet (a screen: a picture, no particles, no outline)
// The rest pose is the finished drawing: the pen lifted at the end of the last arrow (LAP.nyil.x1). The scene finds the sheet's corners from its uv and the pen's lift from the gap between
// the pen's tip and the sheet, so these numbers live here and in the picture (lapterv.mjs imports LAP); the plan's draw (src/site/asztal/epul.ts, TERV) repeats them, and
// scripts/plotter-lap.test.mjs keeps the two equal.
import { Alak, mozgat, forgX, sorban, hengerZ, hengerX, tomb, prof, hossZ, hossX, kepNegy } from './alak.mjs'

/** The sheet's picture in pixels, and the last arrow (data -> screen), at whose end the pen rests: from x0 to the head's tip x1, at height y (from the picture's top), its line's width
 *  (round caps), and its head's length and half height. */
export const LAP = { w: 1400, h: 990, nyil: { x0: 852, x1: 995, y: 380, vastag: 40, fej: { l: 76, f: 46 } } }

export function plotter() {
  const test = new Alak(), szan = new Alak(), toll = new Alak()
  const W = 0.26, H = (W * LAP.h) / LAP.w, X0 = -0.135, Z0 = 0.087, YL = 0.0015 // the sheet (A4 landscape) on the desk: front left corner, size, height
  const UP = 0.012 // the pen's lift
  // the pen's tip over the arrow's end; the picture's top is at the back (the quad's v edge runs back, uv 0,0 = the picture's top left)
  const PX = X0 + W * (LAP.nyil.x1 / LAP.w), PZ = Z0 - H * (1 - LAP.nyil.y / LAP.h)

  // ---- the base on the left (the Y axis, along z): a rounded aluminium housing on four feet, end caps, the motor at the back, a USB socket
  const BX = -0.19, BW = 0.04, BH = 0.026, BY = 0.004, BZ0 = -0.13, BZ1 = 0.098
  for (const z of [BZ0 + 0.014, BZ1 - 0.014]) for (const dx of [-0.013, 0.013]) test.henger(BX + dx, 0, z, 0.0055, BY, 12)
  test.hozzaad(hossZ(prof(BW, BH, [0.009, 0.009, 0.002, 0.002]), BX, BY + BH / 2, BZ0 + 0.006, BZ1 - BZ0 - 0.012))
  for (const z of [BZ0, BZ1 - 0.006]) test.hozzaad(hossZ(prof(BW + 0.003, BH + 0.003, [0.01, 0.01, 0.002, 0.002]), BX, BY + (BH + 0.003) / 2 - 0.0005, z, 0.006))
  // the guide rail on the top: a narrow raised strip
  test.hozzaad(hossZ(prof(0.012, 0.004, [0.0015, 0.0015, 0, 0]), BX, BY + BH + 0.0015, BZ0 + 0.012, BZ1 - BZ0 - 0.024))
  // the Y motor standing on the back cap, its round boss towards the back, four screws on its front
  const MZ = BZ0 - 0.02
  test.hozzaad(tomb(BX, BY, MZ, 0.042, 0.042, 0.034, 0.005, 3))
  test.hozzaad(hengerZ(BX, BY + 0.021, MZ - 0.017 - 0.003, 0.011, 0.003, 18))
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) test.hozzaad(hengerZ(BX + sx * 0.0155, BY + 0.021 + sy * 0.0155, MZ + 0.017, 0.0022, 0.0015, 8))
  test.hozzaad(tomb(BX - BW / 2 - 0.001, BY + 0.008, BZ1 - 0.04, 0.004, 0.006, 0.01, 0.001, 1)) // the USB socket on the outer side

  // ---- the carriage on the base: a saddle over the rail with two wheels on its outer side; the arm sits on it, behind the pen
  const AZ = PZ - 0.02, AY = 0.1 // the arm's axis
  const SY0 = BY + BH - 0.006, SH = AY - SY0 + 0.016
  test.hozzaad(hossZ(prof(0.05, SH, [0.008, 0.008, 0.002, 0.002]), BX, SY0 + SH / 2, AZ - 0.02, 0.04))
  for (const dz of [-0.011, 0.011]) {
    test.hozzaad(hengerX(BX - 0.025 - 0.004, SY0 + 0.008, AZ + dz, 0.0075, 0.004, 16))
    test.hozzaad(hengerX(BX - 0.025 - 0.0055, SY0 + 0.008, AZ + dz, 0.0025, 0.0015, 8))
  }
  // the X motor on the carriage's back face, facing back
  test.hozzaad(tomb(BX + 0.006, AY - 0.024, AZ - 0.02 - 0.017, 0.034, 0.034, 0.034, 0.004, 3))
  test.hozzaad(hengerZ(BX + 0.006, AY - 0.007, AZ - 0.054 - 0.003, 0.009, 0.003, 16))

  // ---- the arm: a slim rounded bar that slides through the saddle (x), a pulley cap at its tip, an end stop behind the saddle. It moves as one with the pen carriage and the
  // pen (owner 2026-12-17: "A ceruza ha elmegy az egész menjen el"), so it starts left of the saddle: the draw's start pulls it 2.7 cm further left
  const AX0 = BX - 0.042, AX1 = 0.162
  szan.hozzaad(hossX(prof(0.018, 0.016, [0.004, 0.004, 0.004, 0.004]), AX0, AY, AZ, AX1 - AX0))
  szan.hozzaad(hossX(prof(0.021, 0.019, [0.005, 0.005, 0.005, 0.005]), AX1, AY, AZ, 0.008))
  szan.henger(AX1, AY + 0.0095, AZ, 0.0065, 0.003, 18)
  szan.hozzaad(hossX(prof(0.021, 0.019, [0.005, 0.005, 0.005, 0.005]), AX0 - 0.006, AY, AZ, 0.006))

  // ---- the pen carriage: a sled on the arm (top plate, front plate), two small wheels on top, the lift servo, the pen clamp with a thumbscrew
  szan.hozzaad(tomb(PX, AY + 0.008, AZ, 0.032, 0.004, 0.026, 0.003, 2))
  for (const dx of [-0.009, 0.009]) szan.henger(PX + dx, AY + 0.012, AZ - 0.004, 0.0042, 0.003, 14)
  const FZ = AZ + 0.01 // the front plate's back face
  szan.hozzaad(new Alak().hasab(prof(0.03, 0.042, [0.004, 0.004, 0.004, 0.004]).map(([x, y]) => [x, -y]), 0, 0.004).alakit(sorban(forgX(90), mozgat([PX, AY - 0.008, FZ]))))
  szan.hozzaad(tomb(PX - 0.019, AY - 0.012, FZ + 0.002, 0.008, 0.022, 0.012, 0.0015, 1))
  const KY = AY - 0.022
  szan.hozzaad(tomb(PX, KY, (FZ + 0.004 + PZ + 0.008) / 2, 0.016, 0.012, PZ + 0.008 - FZ - 0.004, 0.002, 2))
  szan.hozzaad(hengerZ(PX, KY + 0.006, PZ + 0.007, 0.0028, 0.006, 10))
  szan.hozzaad(hengerZ(PX, KY + 0.006, PZ + 0.013, 0.0045, 0.003, 12))

  // ---- the pen, lifted: cone tip, tip collar, grip, body, cap with a clip
  const y0 = YL + UP
  toll.henger(PX, y0, PZ, 0.0011, 0.003, 8)
  toll.henger(PX, y0 + 0.003, PZ, 0.0024, 0.004, 12)
  toll.henger(PX, y0 + 0.007, PZ, 0.0036, 0.008, 14)
  toll.henger(PX, y0 + 0.015, PZ, 0.005, 0.088, 18)
  toll.henger(PX, y0 + 0.103, PZ, 0.0058, 0.028, 18)
  toll.henger(PX, y0 + 0.131, PZ, 0.0042, 0.004, 14)
  toll.hozzaad(tomb(PX, y0 + 0.104, PZ + 0.0064, 0.0028, 0.024, 0.0018, 0.0006, 1))

  // ---- the sheet: a quad on the desk, the picture's bottom towards the viewer
  const lap = kepNegy([X0, YL, Z0], [W, 0, 0], [0, 0, -H], [0, 1, 0])

  // centred on x/z over the solid parts, standing on y = 0
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]
  for (const b of [test, szan, toll]) {
    const h = b.hatar()
    for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], h.mn[a]); mx[a] = Math.max(mx[a], h.mx[a]) }
  }
  const el = [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2]
  const at = (q) => [q[0] + el[0], q[1] + el[1], q[2] + el[2]]
  for (const b of [test, szan, toll]) b.alakit(mozgat(el))
  for (let k = 0; k < lap.p.length; k += 3) lap.p.splice(k, 3, ...at(lap.p.slice(k, k + 3)))
  const resz = (nev, b) => ({ nev, anyag: 'test', p: Float32Array.from(b.p), n: Float32Array.from(b.n), i: Uint32Array.from(b.i) })
  return {
    reszek: [
      resz('g_test', test),
      resz('g_szan', szan),
      resz('g_toll', toll),
      { nev: 'g_lap', anyag: 'kepernyo_lap', p: Float32Array.from(lap.p), n: Float32Array.from(lap.n), i: Uint32Array.from(lap.i), uv: Float32Array.from(lap.uv) },
    ],
    /** Where the cable lands: on the desk, at the base's outer side, near its front. */
    kabel: at([BX - BW / 2 - 0.004, 0.004, BZ1 - 0.04]),
    /** The balloon's point: on the arm's top face, near its tip (the arm slides 2.7 cm at most, so the point stays on it). */
    ballon: at([AX1 - 0.045, AY + 0.008, AZ]),
  }
}
