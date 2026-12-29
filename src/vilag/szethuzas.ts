// The exploded view of each object (the owner's picks of 2026-12-14 and 2026-12-17): the laptop's picture drawn out along its own axis, the plotter's sheet lifted off the desk and turned up to the
// viewer. One source for both places that show it: the part pages' baked stills (scripts/allokep.mjs, through the scene's `kiegeszit` hook) and the flight out of the home page
// (src/vilag/index.ts), which draws the object apart on the way and ends in exactly the still's view, so that the part page's picture takes over without a jump (DESIGN.md section 4).
import { Matrix4, Mesh, Vector3, type Object3D, type OrthographicCamera } from 'three'
import type { Resz } from './index'

/** The still's box: width x height of the picture in CSS pixels as it is baked (scripts/allokep.mjs; the page shows it 440 px wide at most). */
export const ALLO_W = 480
export const ALLO_H = 440
/** The room round the object in the still. */
const RAHAGYAS = 1.32

export interface Szethuzas {
  /** Draws the layer out: 0 the object as it stands on the desk, 1 the still's exploded view. */
  all: (k: number) => void
  /** The still's view in the resting camera's space: its centre and half-height (its width follows from ALLO_W : ALLO_H). */
  nezet: { cx: number; cy: number; fel: number }
  /** The centre line's two ends (world). */
  tengely: [Vector3, Vector3]
  /** What the still's two balloons mark: each a point and the points of its part (world, drawn out). */
  jel: [Vector3, Vector3[]][]
}

/** Every vertex of a mesh in world space. */
const csucsok = (m: Mesh): Vector3[] => {
  const p = m.geometry.attributes.position
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld))
}
const kozep = (pk: Vector3[]) => pk.reduce((a, q) => a.add(q), new Vector3()).divideScalar(pk.length)
/** Smooth 0..1 between two moments of the way. */
const sima = (k: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (k - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

/** Measured on the model at rest, with the camera in its resting pose; the model is left as it was. */
export function szethuzas(resz: Resz, gyoker: Object3D, kamera: OrthographicCamera): Szethuzas {
  const mesh = (nev: string) => gyoker.getObjectByName(nev) as Mesh
  gyoker.updateMatrixWorld(true)
  const kep = mesh(resz === 'weboldal' ? 'l_kepernyo' : 'g_lap')
  const helye = csucsok(kep)
  const elotte = kozep(helye)
  const alap = kep.matrixWorld.clone()
  const szulo = kep.parent!.matrixWorld.clone().invert()
  const nyugvo = [kep.position.clone(), kep.quaternion.clone(), kep.scale.clone()] as const
  /** The layer's move in world space at `k`. */
  let mozdulat: (k: number) => Matrix4
  let n = new Vector3()
  if (resz === 'weboldal') {
    // the screen's normal, towards the viewer
    n = helye[1].clone().sub(helye[0]).cross(helye[2].clone().sub(helye[0])).normalize()
    if (n.dot(new Vector3(0, 0, -1).transformDirection(kamera.matrixWorld)) > 0) n.negate()
    mozdulat = (k) => new Matrix4().makeTranslation(n.clone().multiplyScalar(0.2 * k))
  } else {
    // the sheet turns up about its front edge, so that the plan reads (the concept's "the sheet lifted", the owner's pick of 2026-12-17)
    const uv = kep.geometry.attributes.uv
    const sarok = (u: number, v: number) => helye[helye.findIndex((_, i) => Math.abs(uv.getX(i) - u) < 1e-3 && Math.abs(uv.getY(i) - v) < 1e-3)]
    const [bal, jobb, hatul] = [sarok(0, 1), sarok(1, 1), sarok(0, 0)]
    const el = jobb.clone().sub(bal).normalize()
    const elol = bal.clone().add(jobb).multiplyScalar(0.5)
    const forgat = (szog: number) =>
      new Matrix4().makeTranslation(elol).multiply(new Matrix4().makeRotationAxis(el, szog)).multiply(new Matrix4().makeTranslation(elol.clone().negate()))
    // the turn that lifts the back edge (its sign depends on the quad's winding)
    const SZOG = (55 * Math.PI) / 180
    const elojel = hatul.clone().applyMatrix4(forgat(SZOG)).y > hatul.y ? 1 : -1
    // and a little up off the desk and towards the viewer, so that the pen's top still shows over the sheet's top edge
    const eltol = new Vector3(0, 0, 1).transformDirection(kamera.matrixWorld).setY(0).normalize().multiplyScalar(0.13).setY(0.03)
    // on the way it slides out from under the pen first and turns up after, so that it does not pass through the arm
    mozdulat = (k) => forgat(elojel * SZOG * sima(k, 0.3, 1)).premultiply(new Matrix4().makeTranslation(eltol.clone().multiplyScalar(sima(k, 0, 0.75))))
  }
  const all = (k: number) => {
    if (k <= 0) {
      kep.position.copy(nyugvo[0])
      kep.quaternion.copy(nyugvo[1])
      kep.scale.copy(nyugvo[2])
    } else mozdulat(k).multiply(alap).premultiply(szulo).decompose(kep.position, kep.quaternion, kep.scale)
  }

  all(1)
  gyoker.updateMatrixWorld(true)
  const kihuzva = csucsok(kep)
  let tengely: [Vector3, Vector3]
  const jel: [Vector3, Vector3[]][] = [[kozep(kihuzva), kihuzva]]
  if (resz === 'weboldal') {
    tengely = [elotte.clone().addScaledVector(n, -0.3), kozep(kihuzva)]
    jel.push([elotte.clone(), helye])
  } else {
    // the centre line is the pen's own axis (a line from where the sheet lay to where it is now would run behind the sheet), from the tip up past the pen's top; the second balloon marks the
    // plotter's body (the spot where the sheet lay is bare desk now, and the pen stands half behind the sheet)
    const toll = csucsok(mesh('g_toll'))
    const t = kozep(toll)
    tengely = [new Vector3(t.x, Math.min(...toll.map((q) => q.y)), t.z), new Vector3(t.x, Math.max(...toll.map((q) => q.y)) + 0.05, t.z)]
    const test = csucsok(mesh('g_test'))
    jel.push([kozep(test), test])
  }
  // the frame: the drawn-out object's box with the centre line, a little loose
  const pontok: Vector3[] = [...tengely]
  gyoker.getObjectByName(resz === 'weboldal' ? 'laptop' : 'gep')!.traverse((x) => {
    if (!(x instanceof Mesh) || (x as { isLineSegments2?: boolean }).isLineSegments2) return
    const pk = csucsok(x)
    const lepes = Math.max(1, Math.floor(pk.length / 400))
    for (let i = 0; i < pk.length; i += lepes) pontok.push(pk[i])
  })
  const [x0, x1, y0, y1] = pontok.reduce(
    (d, q) => {
      const v = q.clone().applyMatrix4(kamera.matrixWorldInverse)
      return [Math.min(d[0], v.x), Math.max(d[1], v.x), Math.min(d[2], v.y), Math.max(d[3], v.y)]
    },
    [Infinity, -Infinity, Infinity, -Infinity],
  )
  all(0)
  gyoker.updateMatrixWorld(true)
  const fel = Math.max((y1 - y0) / 2, ((x1 - x0) / 2) * (ALLO_H / ALLO_W)) * RAHAGYAS
  return { all, nezet: { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, fel }, tengely, jel }
}
