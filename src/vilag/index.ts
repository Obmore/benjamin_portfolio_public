// The home page's 3D workbench (DESIGN.md section 4; owner's pick of 2026-12-14 21:12: "professional models with light particles", the old world's light language).
// A real laptop model (Sketchfab, CC BY, credit in the imprint) and our own arm pen plotter with its sheet, prepared by
// scripts/modellek/epit.mjs into public/vilag/asztal.glb, are drawn as LIGHT: the bodies are filled with the page's own paper colour (they only hide what is behind
// them), and the form is made of particles sitting on the surfaces, a thin edge line, and a stream of particles along the signal cable. The screens (the laptop's
// page and the plotter's sheet) are real pictures with no particles on them. No blurred light pool, no glow on text or UI.
// One orthographic oblique view, like the drawing it replaces. The workbench is alive (owner's pick "A + C" of 2026-12-15, DESIGN.md sections 3c and 4): the particles sparkle, a signal
// packet with a tail runs on the cable and each object wakes (brighter) when it reaches it, a few dust specks rise, and the camera sways a few degrees with the mouse. In a flight the
// other objects' particles run back onto the cable (the "particle transition"). All of it stands still under reduced motion, while the page's motion control is on pause, and from tier 2.
//
// This file is built as ONE self-contained module (vite.config.ts, `vilag()`), loaded by the home page's script (src/site/asztal/asztal.ts) only on a wide
// screen with WebGL2 and a good connection. It has no top-level side effect: `inditas()` starts it. If anything fails, the SVG drawing stays.

import {
  AdditiveBlending,
  Box3,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  NormalBlending,
  Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  type Material,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import { szethuzas, type Szethuzas } from './szethuzas'
import { csatlakozok, dugoSarkok, kabelIv, kabelKoveti } from './kabel'
import { KEP, KEP_MS, KEP_URES_MS, TERV, TERV_MS, TERV_URES_MS, kepAllapot, lagy, tervAllapot } from '../site/asztal/epul'

export type Resz = 'weboldal' | 'mernoki'

/** The page's pens, read from the CSS tokens (src/site/fooldal/jel-tokens.css) so that the scene has no colour of its own. */
export interface Tollak {
  papir: string
  tinta: string
  halvany: string
  sraff: string
  arany: string
  aranyForro: string
  cian: string
  /** The page edge (hairlines): the ground grid. Optional: falls back to the muted label colour. */
  szel?: string
}

export interface Inditas {
  tarolo: HTMLElement
  modell: string
  /** The page's own pictures instead of the model's on the laptop's screen and on the plotter's sheet: the English page's (src/site/asztal/nyelvi-kep.ts). As large as the model's. */
  kepek?: Partial<Record<Resz, string>>
  tollak: Tollak
  /** Is the signal allowed to move now (no reduced motion, no pause)? Asked every frame. */
  mozoghat: () => boolean
  /** Is the ambient life allowed now (sparkle, wake, dust, sway)? Default: the same as `mozoghat`. The page keeps the signal standing while a leader line shows, but the rest runs on. */
  elet?: () => boolean
  /** A damaged message stands on the cable (the page's note shows it): the signal is off, and the next one sets out from the laptop. Asked every frame. */
  megallt?: () => boolean
  /** What the laptop's screen shows on the home page, laid over the model's own picture and as large as it: the page draws on it and says so (`kepernyoFriss`). In a flight to the laptop's part
   *  the model's own picture comes back (the part page's still shows that one). Without it the model's picture stands alone. */
  kepernyo?: HTMLCanvasElement
  /** The balloon number of each part, as in the parts list. */
  ballonok: Record<Resz, number>
  /** A click on an object: the page opens that part (the page decides between the camera flight and a plain link). */
  valaszt: (resz: Resz, e: MouseEvent) => void
  /** The part the pointer has come over ('' for none). */
  alatta?: (resz: Resz | '') => void
  /** The balloons have moved with the end of a flight home (the page aims a shown leader line again). */
  ballonMozdult?: () => void
  /** The middle of the cable on the scene's box (CSS pixels), each time the view or the cable moves: the note's leader line ends there. */
  kabelKozep?: (x: number, y: number) => void
  /** The quality tier changed (DESIGN.md section 4a): 1 reduced, 2 still, 3 the SVG drawing (the page then takes the scene away). Called in memory only; nothing is stored. */
  szintValt?: (szint: Szint) => void
  /** False: the loop does not feed the tier meter (a test feeds it fake frame times, because a software GPU is always slow). Default true. */
  sajatMero?: boolean
  /**
   * A hook for pictures made by scripts (scripts/allokep.mjs) that need more than the scene shows: it gets the parts of the scene right after they are built
   * (a part page's baked still with its exploded view). Never set by the page.
   */
  kiegeszit?: (k: Kiegeszites) => void
  /** Where the part page will show the part's still, in CSS pixels of the scene's box: the flight ends there. Asked at the start of a flight and after a resize. Default: the middle of the box. */
  hova?: (resz: Resz) => Doboz
}

/** A box in CSS pixels. */
export interface Doboz {
  x: number
  y: number
  w: number
  h: number
}

/** Tiers: 0 full, 1 reduced (pixel ratio 1, half the particles), 2 still (the signal stands, no flight), 3 the SVG drawing. */
export type Szint = 0 | 1 | 2 | 3

export interface Kiegeszites {
  scene: Scene
  kamera: OrthographicCamera
  gyoker: Object3D
  renderer: WebGLRenderer
  /** Camera-space box of a part's body points: [x0, x1, y0, y1]. */
  doboz: (resz: Resz) => [number, number, number, number]
  /** Put the camera frustum on a centre and a half-height (the width follows the canvas) and draw one frame now. */
  nezet: (cx: number, cy: number, fel: number) => void
  /** The world position of an anchor node of the model. */
  horgony: (nev: string) => Vector3
  /** A part's exploded view (szethuzas.ts). */
  szet: Record<Resz, Szethuzas>
  /** The project of the point on the canvas, in CSS pixels. */
  kepre: (p: Vector3) => { x: number; y: number }
}

export interface Vilag {
  /** Light one part (it gets brighter, the others fade), or none. */
  jelol: (resz: Resz | '') => void
  /** The page has drawn on the laptop's screen (`kepernyo`), or the signal's state changed: one frame. */
  kepernyoFriss: () => void
  /** Stop rendering and free the GPU. */
  leall: () => void
  /** Median time of the render call over the last 120 drawn frames, ms (CPU side; for tests and the PR's numbers). */
  keretIdo: () => number
  /** Freeze the arrival at a fraction 0..1 (pictures and tests), or `null` to let it run. */
  erkezes: (fok: number | null) => void
  /** The part lit now ('' for none). */
  kiemelt: () => Resz | ''
  /** Frames drawn so far (frames are drawn on demand, so a still scene stops counting). */
  keretek: () => number
  /** The brightness factor 0..1 of a part's screen picture (1 at rest; in a flight the other parts' screens fall dark with their particles). */
  ekranFeny: (resz: Resz) => number
  /** The camera flies to a part (REPULES_MS, DESIGN.md section 4) and ends in the part page's still: its place, its size, its exploded view. The page navigates by its own timer, not by this one. */
  repul: (resz: Resz) => void
  /** The way back (the back/forward cache): the scene stands where a flight to the part ends, and flies home from there, once `indul` settles (or 400 ms have passed). */
  haza: (resz: Resz, indul?: Promise<unknown>) => void
  /**
   * The page is leaving for a part (or comes back from it): the part's object alone as a picture in the still's own frame, and where that picture stands on the stage now. The scene goes on without
   * the object and stands still until `atadVege`. After a finished flight the picture stands in the still's place and the stage is empty.
   */
  atad: (resz: Resz) => { kep: HTMLCanvasElement; hely: Doboz }
  /** The hand-over is over: the scene has its object back and runs on. */
  atadVege: () => void
  /** Holds a flight to a part at a moment of its own (0..1; pictures and tests), or lets everything go home at once (null). */
  repulAll: (resz: Resz, fok: number | null) => void
  /** Cancel a flight (Esc, a second click, bfcache): the camera comes home. `azonnal` cuts without a move. */
  visszaall: (azonnal?: boolean) => void
  /** The flight now: the part and its progress 0..1, or null. */
  repules: () => { resz: Resz; fok: number } | null
  /** The quality tier now. */
  szint: () => Szint
  /** The ambient life now (tests and the PR's numbers): is it running, is the dust drawn, the camera's sway in radians, the signal's place 0..1 on the cable. */
  elet: () => { aktiv: boolean; por: boolean; kileng: number; jel: number; kulon: number }
  /** A point of the cable (0 its start at the laptop, 1 its end at the plotter) in window CSS pixels, where a click sends the extra packet (tests and pictures). */
  kabelPont: (u: number) => { x: number; y: number }
  /** A point of the laptop's picture (its own pixels, epul.ts) in window CSS pixels (tests and pictures). */
  kepPont: (x: number, y: number) => { x: number; y: number }
  /** A lit part's pick-up now: how far it is lifted (metres; 0 at rest and always 0 where the life stands) and how far its corner marks on the desk are drawn (0..1). */
  emeles: (resz: Resz) => { y: number; jel: number }
  /** Feed one frame time (ms) to the tier meter, as the loop does; for tests, because a software GPU is always slow. */
  szintMeres: (ms: number) => void
  /** The plotter's pen dips once onto the sheet and lifts (200 ms). Ignored before the pen has drawn the plan, while the draw or a dip runs, in a flight, and where the life stands (reduced motion, the pause key, tier 2); during the idle homing it sends the arm back first (300 ms) and dips then. */
  koppint: () => void
  /** Starts the idle calibration at once (pictures and tests). */
  kalibral: () => void
  /** Where a part's points are on the stage now, in CSS pixels of the stage box (tests and the PR's numbers: the sway's extremes must keep it inside the stage). */
  reszDoboz: (resz: Resz) => { x0: number; y0: number; x1: number; y1: number }
  /** The two machines' left and right edge on the scene's box at the resting view (CSS pixels): the dimension line under them measures these. */
  readonly nyugvoSzel: readonly [number, number]
  /** Plays one half of the workbench's work again (DESIGN.md section 3c, 13): the laptop builds the page, or the plotter draws the plan. For the page: a mouse that rests on the part's row, or the
   *  keyboard's focus on it. Ignored while that half runs, in a flight, and where the life stands. */
  jatszd: (resz: Resz) => void
  /** Finishes both halves (and the pen's own small moves) at once and draws that picture before it returns: the page leaves with whole objects (`pageswap`: the browser's picture of the old page goes on into the part page's still). */
  befejez: () => void
  /** Holds one half of the work at a time of its own (ms; pictures and tests), or lets it go (null): it is then finished, the pen at rest. */
  all: (resz: Resz, ms: number | null) => void
  /** The laptop's screen now (tests): is its play running, its time (ms), how many plays have started, and whether the finished page stands on it. */
  kep: () => { aktiv: boolean; ms: number; db: number; kesz: boolean }
  /** The plotter's pen now (tests and the PR's numbers): is a motion running and which ('rajz' the plan's draw, 'kopp' a dip, 'kalib' the idle homing), its progress 0..1, how far the pen is down (0 lifted, 1 on
   *  the paper), how many motions have started, whether the plan is on the sheet, and whether blank paper still covers some of it. */
  toll: () => { aktiv: boolean; fajta: 'rajz' | 'kopp' | 'kalib' | ''; fok: number; le: number; db: number; rajzolt: boolean; takar: boolean }
  /**
   * The page's theme changed (the title block's switch, DESIGN.md section 3): the scene takes the new pens at once, with no new model and no new arrival. Every colour that was read
   * from the tokens is set again (particles, outlines, the ground grid and the footprint, the fills, the signal dot, the dust) and the particles' blend follows
   * the new paper (light paper: ink; dark paper: added light). The screens are pictures of their own and stay as they are.
   */
  tollakFrissit: (tollak: Tollak) => void
}

/** Which model group is which part: the laptop is the web part, the plotter (its group keeps the name "gep", machine) the engineering part. */
const RESZEK: Record<string, Resz> = { laptop: 'weboldal', gep: 'mernoki' }
/** The parts that are screens (a real picture, no particles, no outline): the laptop's display and the plotter's sheet. */
const KEPERNYO = /^(l_kepernyo|g_lap)$/
const NINCS_KONTUR = /^(l_kepernyo|g_lap)/
/** Particles per square metre of surface, the cap per mesh, and the fixed seed (the picture is the same on every load and in every test). */
const SURUSEG = 380000
const MAX_PONT = 30000
const MAG = 20261215
/** The two machines are drawn like a pen drawing (the laptop too since 2026-12-30): the light comes from the right front above, so the faces turned from it get the particles (the hatching) and the lit
 *  faces only a few (the outline carries them). Without this the whole body was an even grain and read as noise. */
const SZORAS_FENY = new Vector3(0.6, 0.7, 0.4).normalize()
const SZORAS = /^[gl]_/
/** The shadow on the ground: the direction it falls (away from the light) and its length as a share of the object's height. */
const ARNYEK_IRANY = new Vector3(-0.6, 0, -0.4).normalize()
const ARNYEK_HOSSZ = 0.32
/** The laptop's is shorter: only its lid is tall, and on the part page's still a longer one ran out of the picture. */
const ARNYEK_LAPTOP = 0.18

/** The least size a particle is drawn at, device pixels. The points are 1.1-5 CSS pixels wide, so on a 1x or 1.5x screen most were smaller than two device pixels: such a point shows or not by
 *  where it falls between the pixels' centres (at 1.65 px its ink varies by 69 %, at 2.8 px by 4 %), so everything that moved crackled. */
const PONT_MIN = 2.8
/** While the plotter's arm travels, its grain fades to this share and the outline carries the form, as on the line drawing: a sparse random grain that moves by its own size in each frame
 *  flickers however well each point is drawn. The time in which it goes and comes back, ms. */
const SZEMCSE_MOZGO = 0.2
const SZEMCSE_IDO = 180
/** The plotter's moving parts: the arm with the pen carriage, and the pen. */
const MOZGO = /^g_(szan|toll)$/

/** The outline of a body seen along `nezet` (world): the edges between a face turned to the viewer and one turned away, as pairs of points in the body's own space. The crease edges do not hold
 *  it where the body is round (the arm, the pen). */
function sziluett(h: Mesh, nezet: Vector3): number[] {
  const g = h.geometry
  const pos = g.attributes.position
  const db = g.index ? g.index.count : pos.count
  const p = [new Vector3(), new Vector3(), new Vector3()]
  const n = new Vector3()
  const el = new Map<string, { felenk: boolean; a: Vector3; b: Vector3 }>()
  const ki: number[] = []
  const nev = (v: Vector3) => `${Math.round(v.x * 1e5)},${Math.round(v.y * 1e5)},${Math.round(v.z * 1e5)}`
  for (let i = 0; i < db; i += 3) {
    for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(pos, g.index ? g.index.getX(i + k) : i + k)
    const nevek = p.map(nev)
    if (new Set(nevek).size < 3) continue
    const [a, b, c] = p.map((v) => v.clone().applyMatrix4(h.matrixWorld))
    const felenk = n.copy(b).sub(a).cross(c.sub(a)).dot(nezet) < 0
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3
      const kulcs = [nevek[k], nevek[j]].sort().join(' ')
      const masik = el.get(kulcs)
      if (!masik) el.set(kulcs, { felenk, a: p[k].clone(), b: p[j].clone() })
      else if (masik.felenk !== felenk) ki.push(...p[k].toArray(), ...p[j].toArray())
    }
  }
  return ki
}

/** The corners of some bodies that stand furthest out in some direction, in the world: all that their common outline on the screen can be made of (from any camera, to a pixel or two). */
function szelsok(testek: readonly Mesh[]): Vector3[] {
  const IRANY = 160
  const irany: Vector3[] = []
  for (let i = 0; i < IRANY; i++) {
    // directions spread evenly over the sphere (a golden spiral)
    const y = 1 - (2 * (i + 0.5)) / IRANY
    const g = i * Math.PI * (3 - Math.sqrt(5))
    const s = Math.sqrt(1 - y * y)
    irany.push(new Vector3(Math.cos(g) * s, y, Math.sin(g) * s))
  }
  const tav = irany.map(() => -Infinity)
  const ki = irany.map(() => new Vector3())
  const v = new Vector3()
  for (const h of testek) {
    const poz = h.geometry.attributes.position
    for (let k = 0; k < poz.count; k++) {
      v.fromBufferAttribute(poz, k).applyMatrix4(h.matrixWorld)
      for (let i = 0; i < IRANY; i++) {
        const d = v.dot(irany[i])
        if (d <= tav[i]) continue
        tav[i] = d
        ki[i].copy(v)
      }
    }
  }
  return ki.filter((p, i) => ki.findIndex((q) => q.equals(p)) === i)
}

/** Whether a point lies in the convex outline of some points of the screen, or within `tures` px of it. */
function burkonBelul(pontok: { x: number; y: number }[], x: number, y: number, tures: number): boolean {
  // outside, if a line through the point keeps every point on one side: the widest gap between the points' directions, seen from (x, y), is then over half a turn
  const szogek = pontok.map((p) => Math.atan2(p.y - y, p.x - x)).sort((a, b) => a - b)
  let res = 2 * Math.PI - szogek[szogek.length - 1] + szogek[0]
  for (let i = 1; i < szogek.length; i++) res = Math.max(res, szogek[i] - szogek[i - 1])
  return res <= Math.PI || pontok.some((p) => Math.hypot(p.x - x, p.y - y) <= tures)
}

/** A small seeded generator (mulberry32). */
function veletlen(mag: number): () => number {
  let a = mag >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The arrival: the particles run out of the signal cable and settle on the surfaces (DESIGN.md section 4). */
const ERKEZES_MS = 700
/** The camera flight: it starts at once and settles long (cubic-bezier(0.5, 0, 0.3, 1)), and it is over when the page navigates (asztal.ts, the same time): the object stands in the still's place. */
export const REPULES_MS = 560
/** The object comes apart (szethuzas.ts) from this moment of the flight on, and is apart at its end. */
const REPULES_SZET = 0.22
/** From here on the picked object loses its highlight and is set down, so that it lands in the still's own light. */
const REPULES_LETESZ = 0.45
/** In a flight the other objects' light stays this bright while their particles run back onto the cable (the chosen one is at the highlight); they leave through the arrival's own curve. */
const REPULES_HALVANY = 0.75
/** Each part's place on the cable (0..1): the packet reaches the laptop at the start and the plotter at the cable's end; an object wakes (brighter) as it passes. */
const CSOMAG_HELY: Record<Resz, number> = { weboldal: 0.03, mernoki: 0.95 }
/** One way of the signal along the cable, ms: the question out, then the answer back. */
const JEL_MS = 2600
/** The camera sways with the mouse: the most it turns to either side and up/down (radians), and the time it takes to follow (ms). */
const KILENG_X = 0.075
const KILENG_Y = 0.04
/** The resting frame's margin round the objects and round the sway's reach: about 8 % of the stage's width on each side at 1.2. It was 1.14 (without the sway) with the objects side by side. */
const ALAP_RAHAGYAS = 1.2
const KILENG_IDO = 240
const POR_DB = 520

/** cubic-bezier(0.5, 0, 0.3, 1) solved for t: x(u) = t by Newton steps, then y(u). */
function kameraLagy(t: number): number {
  const x1 = 0.5, y1 = 0, x2 = 0.3, y2 = 1
  const b = (u: number, a: number, c: number) => 3 * a * u * (1 - u) * (1 - u) + 3 * c * u * u * (1 - u) + u * u * u
  const d = (u: number) => 3 * x1 * (1 - u) * (1 - u) + 6 * (x2 - x1) * u * (1 - u) + 3 * (1 - x2) * u * u
  let u = t
  for (let i = 0; i < 8; i++) {
    const dx = b(u, x1, x2) - t
    const m = d(u)
    if (Math.abs(dx) < 1e-5 || m < 1e-6) break
    u -= dx / m
  }
  return b(Math.min(1, Math.max(0, u)), y1, y2)
}

/** The time at which kameraLagy reaches `e`. */
function visszaIdo(e: number): number {
  let a = 0, b = 1
  for (let i = 0; i < 24; i++) {
    const k = (a + b) / 2
    if (kameraLagy(k) < e) a = k
    else b = k
  }
  return e >= 1 ? 1 : e <= 0 ? 0 : (a + b) / 2
}

/** The tier meter (DESIGN.md section 4a): only gaps between frames drawn one after the other, the last 90, never the first 30 (shader compile), never a gap over 100 ms. */
const MERO_ABLAK = 90
const MERO_ELDOB = 30

/** The least time between two frames of the scene, ms: every display frame up to 100 Hz, every second one at 120-165 Hz, every third at 240 Hz (80 a second). With the scene at
 *  240 frames a second a small CSS transition anywhere on the page (a hover, the frame's zone mark) stopped the whole page for 262 ms: on the owner's 240 Hz laptop, 2026-12-22, 7 of 32
 *  transitions at 240 a second, 3 of 32 at 120, none of 32 at 80. (The reason inside the browser is not known.) The cap makes the stop rare, not impossible (3 of 64 in a later run at 80), so the
 *  page's hover transitions are also off while the scene is on (mozdulat-fooldal.css). The value stands between two frames at 240 Hz (8.3) and one at 100 Hz (10), so that the timestamps' jitter
 *  does not change which frame is drawn. */
const KERET_MIN = 9

export async function inditas(o: Inditas): Promise<Vilag> {
  const { tarolo, tollak } = o
  const vaszon = document.createElement('canvas')
  vaszon.className = 'jelenet3d-vaszon'
  tarolo.append(vaszon)

  // Anti-aliasing is decided here, once (it cannot be switched on a live context).
  const renderer = new WebGLRenderer({ canvas: vaszon, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = NoToneMapping
  renderer.setClearColor(0x000000, 0)
  const scene = new Scene()
  const kamera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 20)
  kamera.position.set(-1.25, 1.35, 2.1)

  const rnd = veletlen(MAG)
  // The pens are kept as objects so that a theme change (`tollakFrissit`) can set them again in place.
  const reszSzin: Record<Resz, Color> = {
    weboldal: new Color(tollak.aranyForro),
    mernoki: new Color(tollak.cian),
  }
  const elSzin: Record<Resz, Color> = { weboldal: new Color(tollak.arany), mernoki: new Color(tollak.cian) }

  // ---- the model
  // (a picture that does not come leaves the model's own in its place)
  const kepbe = (url?: string) => (url ? new TextureLoader().loadAsync(url).catch(() => null) : null)
  const [gltf, ...kepek] = await Promise.all([new GLTFLoader().loadAsync(o.modell), kepbe(o.kepek?.weboldal), kepbe(o.kepek?.mernoki)])
  // A context lost during the download has no listener yet (it is set below, in the same turn as everything from here on): there is nothing to show, so the drawing stays.
  if (renderer.getContext().isContextLost()) {
    vaszon.remove()
    throw new Error('the WebGL context was lost while the model was loading')
  }
  const gyoker = gltf.scene
  scene.add(gyoker)
  gyoker.updateMatrixWorld(true)
  const csomopont = (nev: string) => gyoker.getObjectByName(nev) as Object3D | undefined
  const horgony = (nev: string) => (csomopont(nev) ? csomopont(nev)!.getWorldPosition(new Vector3()) : new Vector3())

  // The fill: the page's own paper colour, pushed back a little so the outline sits on the surface without z-fighting.
  // (It fades in during the arrival, so that no black silhouette shows while the particles are still on their way.)
  const kitoltes = new MeshBasicMaterial({ color: new Color(tollak.papir), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: true, opacity: 0 })
  // one fill per part: in a flight a part's body disappears with its own particles
  const kitR: Record<Resz, MeshBasicMaterial> = { weboldal: kitoltes.clone(), mernoki: kitoltes.clone() }
  const reszAlatt = (x: Object3D): Resz | '' => {
    for (let y: Object3D | null = x; y; y = y.parent) if (RESZEK[y.name]) return RESZEK[y.name]
    return ''
  }

  // ---- the ground: a faint drawing-sheet grid, drawn in the shader with a line width of one pixel whatever the zoom, fading out towards the canvas edge
  // (the fade is in the shader, not a CSS mask, so no hard canvas edge shows).
  const rács = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { szin: { value: new Color(tollak.szel ?? tollak.halvany) }, felbontas: { value: new Vector2(1, 1) }, ablak: { value: new Vector4(0, 0, 1, 1) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    fragmentShader: `uniform vec3 szin; uniform vec2 felbontas; uniform vec4 ablak; varying vec3 vP;
      float vonal(float c, float lepes) { float x = c / lepes; float g = abs(fract(x - 0.5) - 0.5) / max(fwidth(x), 1e-5); return 1.0 - min(g, 1.0); }
      void main(){
        float kis = max(vonal(vP.x, 0.05), vonal(vP.z, 0.05)) * 0.45;
        float nagy = max(vonal(vP.x, 0.25), vonal(vP.z, 0.25));
        // (it fades towards the edges of the window: the canvas, and at a flight's end the still's own box)
        vec2 uv = (gl_FragCoord.xy / felbontas - ablak.xy) / (ablak.zw - ablak.xy);
        vec2 e = min(uv, 1.0 - uv);
        float kifut = smoothstep(0.0, 0.22, e.x) * smoothstep(0.0, 0.22, e.y);
        float r = length(vP.xz) / 1.15;
        float a = max(kis, nagy) * kifut * (1.0 - smoothstep(0.55, 1.0, r)) * 0.55;
        gl_FragColor = vec4(szin, a);
        #include <colorspace_fragment>
      }`,
  })
  const talaj = new Mesh(new PlaneGeometry(3, 3), rács)
  talaj.rotation.x = -Math.PI / 2
  talaj.renderOrder = -1
  scene.add(talaj)

  // ---- the particles
  interface Pontok {
    anyag: ShaderMaterial
    resz: Resz | 'kabel'
    alap: number
    /** Whose colour it carries (a cable stream carries the part colour of its half). */
    szinje: Resz
  }
  const pontAnyagok: Pontok[] = []
  // The blend follows the page's paper, so that nothing here assumes a dark page: on a dark paper the points add their light (a glow, the brightness is the colour's strength); on a light paper
  // glow cannot show, so a point is plain ink over the paper (normal blending) and the brightness drives its strength as an alpha, with the resting level 1 (hot: denser, dimmed: fainter).
  // The paper can change while the scene runs (the theme switch), so the choice is a uniform (uVil) and the material's blending, both set again by `tollakFrissit`.
  const vilagosPapir = (papir: string) => {
    const c = new Color(papir)
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.4 // relative luminance (the colour's channels are linear)
  }
  let vilagos = vilagosPapir(tollak.papir)
  const pontAnyag = (szinje: Resz, fenyero: number, resz: Pontok['resz']) => {
    const anyag = new ShaderMaterial({
      // The ambient life lives in these uniforms (all 0 = the still form): uTw sparkle, uWake the object's wake as the signal passes, uSima how far the grain of a moving part has faded, uCom/uP the
      // cable's packet (uP: the packet's head on the cable 0..1, uVissza: it is on its way back, `ut`: the point's own place on it; a tail runs behind the head), uKi how much of it is left on a flight's end.
      uniforms: { szin: { value: reszSzin[szinje].clone() }, fenyero: { value: fenyero }, uAlap: { value: fenyero }, uVil: { value: vilagos ? 1 : 0 }, pr: { value: renderer.getPixelRatio() }, erk: { value: 1 }, uT: { value: 0 }, uTw: { value: 0 }, uWake: { value: 0 }, uP: { value: 0 }, uVissza: { value: 0 }, uCom: { value: 0 }, uSima: { value: 0 }, uEgy: { value: 0 }, uP2: { value: -1 }, uKi: { value: 1 }, uEmel: { value: new Vector2() }, uKab: { value: resz === 'kabel' ? 1 : 0 } },
      vertexShader: `attribute float meret; attribute vec3 kezdo; attribute float kesl; attribute float ut;
        uniform float pr; uniform float erk; uniform float uT; uniform float uTw; uniform float uWake; uniform float uP; uniform float uVissza; uniform float uCom; uniform float uSima; uniform float uEgy; uniform float uP2; uniform vec2 uEmel; uniform float uKab; varying float vA; varying float vTinta;
        float h1(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        void main(){
          float e = clamp((erk - kesl * (1.0 - 0.8 * uEgy)) / 0.45, 0.0, 1.0); e = 1.0 - pow(1.0 - e, 3.0);
          vA = 0.12 + 0.88 * e;
          float h = h1(position * 91.7);
          vec3 p = mix(kezdo, position, e);
          // (the cable's ends rise with a machine that is picked up: kabelKoveti in kabel.ts)
          p.y += uEmel.x * (1.0 - smoothstep(0.06, 0.26, ut)) + uEmel.y * (1.0 - smoothstep(0.07, 0.27, 1.0 - ut));
          vA *= (1.0 + uTw * (0.55 * sin(uT * 2.1 + h * 60.0) + 0.45 * sin(uT * 4.7 + h * 17.0))) * (1.0 + 1.1 * uWake);
          float b = 0.0;
          if (uCom > 0.5) { float d = uVissza > 0.5 ? ut - uP : uP - ut; b = d >= 0.0 ? exp(-d * 14.0) * step(d, 0.45) : 0.0; float d2 = uP2 - ut; if (uP2 >= 0.0 && d2 >= 0.0) b = max(b, exp(-d2 * 14.0) * step(d2, 0.45)); vA *= 1.0 + 3.2 * b; }
          // the cable's own body is a line (kabelResz): its particles show while they run out at the arrival and where the packet passes
          if (uKab > 0.5) vA *= max(1.0 - e, min(1.0, b * 1.6));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          float d0 = meret * pr * (1.0 + (1.0 - e) * 0.6) * (1.0 + 1.2 * b);
          // never drawn under PONT_MIN pixels: a smaller point goes wide and fainter, with the same ink (see PONT_MIN)
          float d1 = max(d0, ${PONT_MIN.toFixed(1)});
          vTinta = (1.0 - uSima) * d0 * d0 / (d1 * d1);
          gl_PointSize = d1;
        }`,
      fragmentShader: `uniform vec3 szin; uniform float fenyero; uniform float uAlap; uniform float uVil; uniform float uKi; varying float vA; varying float vTinta;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.0, d); a = a * a * vA;
          gl_FragColor = uVil > 0.5 ? vec4(szin, min(a * fenyero / uAlap, 1.0)) : vec4(szin * fenyero * a, a);
          #include <colorspace_fragment>
          gl_FragColor.a *= vTinta * uKi; // last, on the alpha alone: the dark theme's blend adds rgb * alpha, so in the brightness it would count more than once
        }`,
      transparent: true,
      depthWrite: false,
      blending: vilagos ? NormalBlending : AdditiveBlending,
    })
    pontAnyagok.push({ anyag, resz, alap: fenyero, szinje })
    return anyag
  }
  const reszPont: Record<Resz, ShaderMaterial> = {
    weboldal: pontAnyag('weboldal', 0.9, 'weboldal'),
    mernoki: pontAnyag('mernoki', 0.9, 'mernoki'),
  }

  // The cable, as the path the particles run out of at arrival and the signal runs on afterwards: from the laptop's side to the plotter's USB socket (the shape and the plugs: ./kabel.ts, the same as
  // the line drawing's). It turns from the web part's gold to the engineering part's cyan half way (the two streams below take a half each).
  const fordulat = (nev: string) => { const q = csomopont(nev)?.quaternion; return q ? 2 * Math.atan2(q.y, q.w) : 0 }
  const harmas = (v: Vector3): [number, number, number] => [v.x, v.y, v.z]
  const [csatL, csatG] = csatlakozok(harmas(horgony('a_kabel_laptop')), fordulat('laptop'), harmas(horgony('a_kabel_gep')), fordulat('gep'))
  const kabelPontok = kabelIv(csatL, csatG)
  const jelUt = new CatmullRomCurve3(kabelPontok.map((p) => new Vector3(...p)), false, 'centripetal')
  jelUt.arcLengthDivisions = 400

  // the resting view's direction (the camera looks at the desk's centre)
  const NEZET = new Box3().setFromObject(gyoker).getCenter(new Vector3()).sub(kamera.position).normalize()
  /** How far the moving parts' grain has faded, 0..1 (SZEMCSE_MOZGO at 1). */
  let sima = 0
  const testek: Mesh[] = []
  const kepernyok: Mesh[] = []
  gyoker.traverse((x) => {
    if (!(x instanceof Mesh)) return
    if (KEPERNYO.test(x.name)) kepernyok.push(x)
    else testek.push(x)
  })

  const kontur: Record<Resz, { el: LineMaterial }> = {
    weboldal: { el: new LineMaterial({ color: elSzin.weboldal, linewidth: 1.0, transparent: true, opacity: 0.8 }) },
    mernoki: { el: new LineMaterial({ color: elSzin.mernoki, linewidth: 1.0, transparent: true, opacity: 0.8 }) },
  }
  const vonalAnyagok = Object.values(kontur).map((k) => k.el)

  // The laptop's screen is a quad a millimetre in front of the lid's own faces, and every point floats up to 1.6 mm off its face: the badge set in the back of the lid came out in front of the
  // picture, as a ring of specks round the page's button. So the points over the screen's area that are not behind the picture (to 3 mm before it) are left out. Those behind it stay: the
  // picture hides them, and the part page's still, where the screen is pulled out, shows them on the lid.
  const [KEP_MOGE, KEP_ELE] = [0.0002, 0.003]
  const kepSik = (() => {
    const k = kepernyok.find((x) => x.name === 'l_kepernyo')
    if (!k) return null
    k.geometry.computeBoundingBox()
    const n = new Vector3().fromBufferAttribute(k.geometry.attributes.normal, 0).transformDirection(k.matrixWorld)
    return { k, doboz: k.geometry.boundingBox!, n, o: new Vector3().fromBufferAttribute(k.geometry.attributes.position, 0).applyMatrix4(k.matrixWorld) }
  })()
  const vilagban = new Vector3()
  const kepElott = (h: Mesh, v: Vector3) => {
    if (!kepSik) return false
    const tav = vilagban.copy(v).applyMatrix4(h.matrixWorld).sub(kepSik.o).dot(kepSik.n)
    if (tav > KEP_ELE || tav < -KEP_MOGE) return false
    // its place on the screen's plane, in the screen's own frame: inside the quad?
    const q = kepSik.k.worldToLocal(vilagban.add(kepSik.o).addScaledVector(kepSik.n, -tav))
    const { min, max } = kepSik.doboz
    const e = 1e-3 * (max.x - min.x)
    return q.x > min.x - e && q.x < max.x + e && q.y > min.y - e && q.y < max.y + e && q.z > min.z - e && q.z < max.z + e
  }

  for (const h of testek) {
    const resz = reszAlatt(h)
    if (!resz) continue
    const eredeti = h.material as Material
    h.material = kitR[resz]
    eredeti.dispose()
    const vilagMeret = h.getWorldScale(new Vector3()).x || 1
    const g = h.geometry.index ? h.geometry.toNonIndexed() : h.geometry
    const pos = g.attributes.position
    const a = new Vector3(), b = new Vector3(), c = new Vector3()
    let ter = 0
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2)
      ter += b.sub(a).cross(c.sub(a)).length() / 2
    }
    ter *= vilagMeret * vilagMeret
    const szoras = SZORAS.test(h.name)
    const suruseg = szoras ? 0.8 : 1
    const vilagosResz = resz === 'mernoki' ? 0.14 : 0.2
    const db = Math.min(MAX_PONT, Math.max(60, Math.round(ter * SURUSEG * suruseg)))
    const mintavetel = new MeshSurfaceSampler(new Mesh(g))
    // setRandomGenerator is in the library but not in its typings: the seeded generator keeps the picture the same on every load
    ;(mintavetel as unknown as { setRandomGenerator: (f: () => number) => void }).setRandomGenerator(rnd)
    mintavetel.build()
    const p = new Float32Array(db * 3), kz = new Float32Array(db * 3), mr = new Float32Array(db), ks = new Float32Array(db)
    const v = new Vector3(), n = new Vector3(), kv = new Vector3(), nv = new Vector3()
    let i = 0
    for (let minta = 0; minta < db; minta++) {
      mintavetel.sample(v, n)
      if (szoras) {
        // a lit face keeps 14 % of its points, a face turned from the light all of them (resampled until it passes)
        for (let k = 0; k < 24; k++) {
          const fenyes = nv.copy(n).transformDirection(h.matrixWorld).dot(SZORAS_FENY)
          const s = Math.min(1, Math.max(0, (0.45 - fenyes) / 0.6))
          if (rnd() < vilagosResz + (1 - vilagosResz) * s) break
          mintavetel.sample(v, n)
        }
      }
      v.addScaledVector(n, ((szoras ? 0.0001 : 0.0004) + rnd() * (szoras ? 0.0004 : 0.0012)) / vilagMeret)
      p.set([v.x, v.y, v.z], i * 3)
      // the start of the arrival: a point on the cable, in this mesh's own space
      jelUt.getPointAt(rnd(), kv)
      kv.x += (rnd() - 0.5) * 0.05
      kv.z += (rnd() - 0.5) * 0.05
      kv.y += rnd() * 0.03
      h.worldToLocal(kv)
      kz.set([kv.x, kv.y, kv.z], i * 3)
      ks[i] = rnd() * 0.55
      mr[i] = rnd() < (szoras ? 0.015 : 0.06) ? 3.2 + rnd() * 2 : 1.1 + rnd() * 1.3
      // (counted out here, after its random numbers are drawn, so that every other point stays where it was)
      if (resz !== 'weboldal' || !kepElott(h, v)) i++
    }
    const pg = new BufferGeometry()
    pg.setAttribute('position', new Float32BufferAttribute(p.subarray(0, i * 3), 3))
    pg.setAttribute('kezdo', new Float32BufferAttribute(kz.subarray(0, i * 3), 3))
    pg.setAttribute('kesl', new Float32BufferAttribute(ks.subarray(0, i), 1))
    pg.setAttribute('meret', new Float32BufferAttribute(mr.subarray(0, i), 1))
    const pts = new Points(pg, reszPont[resz])
    pts.renderOrder = 3
    if (resz === 'mernoki') {
      // one material for the whole plotter: the fade is each mesh's own, set just before it is drawn
      const mozgo = MOZGO.test(h.name)
      pts.onBeforeRender = () => {
        reszPont.mernoki.uniforms.uSima.value = mozgo ? sima * (1 - SZEMCSE_MOZGO) : 0
        reszPont.mernoki.uniformsNeedUpdate = true
      }
    }
    h.add(pts)
    if (g !== h.geometry) g.dispose()
    if (NINCS_KONTUR.test(h.name)) continue
    const el = new EdgesGeometry(h.geometry, h.name.startsWith('g_') ? 55 : 38)
    const elek = [...el.attributes.position.array, ...sziluett(h, NEZET)]
    const vonal = new LineSegments2(new LineSegmentsGeometry().setPositions(elek), kontur[resz].el)
    vonal.renderOrder = 2
    h.add(vonal)
    el.dispose()
  }
  for (const k of kepernyok) {
    const m = k.material as MeshBasicMaterial & { map?: { colorSpace: string } | null }
    // transparent from the start: the program is compiled once, with or without the opaque shortcut, and a screen fades by its opacity in a flight
    const anyag = new MeshBasicMaterial({ map: (k.material as MeshBasicMaterial).map ?? null, toneMapped: false, transparent: true })
    const sajat = kepek[k.name === 'l_kepernyo' ? 0 : 1]
    if (anyag.map && sajat) anyag.map.source = sajat.source
    if (anyag.map) anyag.map.colorSpace = SRGBColorSpace
    void m
    ;(k.material as Material).dispose()
    k.material = anyag
    k.renderOrder = 1
  }

  // ---- the ground under each object: a thin footprint outline and the hatched cast shadow (light from the right front, so the shadow falls to the left back). Without it the
  // objects floated. Lines only (no fill), in the part's own colour, drawn under the bodies; they dim and fade with the part's outline.
  const talpok: { m: LineMaterial; alap: number; resz: Resz; vonal: Object3D }[] = []
  for (const [nev, resz] of Object.entries(RESZEK)) {
    const csop = csomopont(nev)
    if (!csop) continue
    // the points near the ground (the footprint) and the highest point (the shadow's length), in the group's own frame
    const inv = new Matrix4().copy(csop.matrixWorld).invert()
    const w = new Vector3()
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, magas = 0
    csop.traverse((x) => {
      if (!(x instanceof Mesh) || !testek.includes(x)) return
      const poz = x.geometry.attributes.position
      for (let i = 0; i < poz.count; i++) {
        w.fromBufferAttribute(poz, i).applyMatrix4(x.matrixWorld)
        magas = Math.max(magas, w.y)
        if (w.y > 0.03) continue
        w.applyMatrix4(inv)
        x0 = Math.min(x0, w.x); x1 = Math.max(x1, w.x); z0 = Math.min(z0, w.z); z1 = Math.max(z1, w.z)
      }
    })
    if (!isFinite(x0)) continue
    const pad = 0.004
    x0 -= pad; x1 += pad; z0 -= pad; z1 += pad
    const iranyHelyi = ARNYEK_IRANY.clone().transformDirection(inv).multiplyScalar(magas * (nev === 'laptop' ? ARNYEK_LAPTOP : ARNYEK_HOSSZ))
    const sarkok: [number, number][] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
    const mind8 = [...sarkok, ...sarkok.map(([x, z]): [number, number] => [x + iranyHelyi.x, z + iranyHelyi.z])]
    // convex hull (monotone chain) of the footprint and the footprint shifted by the shadow, in world x/z
    const vilagXZ = mind8.map(([x, z]) => { const q = new Vector3(x, 0, z).applyMatrix4(csop.matrixWorld); return [q.x, q.z] as [number, number] })
    vilagXZ.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const kereszt = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    const also: [number, number][] = [], felso: [number, number][] = []
    for (const q of vilagXZ) { while (also.length > 1 && kereszt(also[also.length - 2], also[also.length - 1], q) <= 0) also.pop(); also.push(q) }
    for (const q of [...vilagXZ].reverse()) { while (felso.length > 1 && kereszt(felso[felso.length - 2], felso[felso.length - 1], q) <= 0) felso.pop(); felso.push(q) }
    const hull = [...also.slice(0, -1), ...felso.slice(0, -1)]
    // hatching at 45 degrees on the ground, every 7 mm, clipped to the hull (Cyrus-Beck)
    const hatch: number[] = []
    const LEPES = 0.007
    const ux = Math.SQRT1_2, uz = -Math.SQRT1_2 // the hatch direction; its normal (nx, nz) is the spacing axis
    const nx = Math.SQRT1_2, nz = Math.SQRT1_2
    let n0 = Infinity, n1 = -Infinity
    for (const q of hull) { const d = q[0] * nx + q[1] * nz; n0 = Math.min(n0, d); n1 = Math.max(n1, d) }
    for (let d = Math.ceil(n0 / LEPES) * LEPES; d < n1; d += LEPES) {
      const px = nx * d, pz = nz * d
      let ta = -Infinity, tb = Infinity
      for (let i = 0; i < hull.length; i++) {
        const A = hull[i], B = hull[(i + 1) % hull.length]
        const ex = B[0] - A[0], ez = B[1] - A[1]
        // inside is the left of an edge of a counter-clockwise hull: cross(e, p - A) >= 0
        const den = ex * uz - ez * ux
        const num = ex * (pz - A[1]) - ez * (px - A[0])
        if (Math.abs(den) < 1e-9) { if (num < 0) { ta = Infinity; break } continue }
        const t = -num / den
        if (den > 0) ta = Math.max(ta, t); else tb = Math.min(tb, t)
      }
      if (ta < tb && isFinite(ta) && isFinite(tb)) hatch.push(px + ux * ta, 0.0006, pz + uz * ta, px + ux * tb, 0.0006, pz + uz * tb)
    }
    const keret: number[] = []
    for (let i = 0; i < 4; i++) {
      const A = sarkok[i], B = sarkok[(i + 1) % 4]
      const a = new Vector3(A[0], 0, A[1]).applyMatrix4(csop.matrixWorld), b = new Vector3(B[0], 0, B[1]).applyMatrix4(csop.matrixWorld)
      keret.push(a.x, 0.0006, a.z, b.x, 0.0006, b.z)
    }
    // (the laptop lies flat: its own outline is its footprint, so it gets the shadow alone)
    for (const [pontok, alap] of [[nev === 'laptop' ? [] : keret, 0.55], [hatch, 0.2]] as const) {
      if (!pontok.length) continue
      const m = new LineMaterial({ color: elSzin[resz], linewidth: 1.0, transparent: true, opacity: alap })
      const vonal = new LineSegments2(new LineSegmentsGeometry().setPositions(pontok), m)
      vonal.renderOrder = -0.5
      vonal.name = `talp-${resz}`
      scene.add(vonal)
      vonalAnyagok.push(m)
      talpok.push({ m, alap, resz, vonal })
    }
  }

  // ---- the pick-up (owner 2026-12-17: "a kijelölt eszközre is menjen valami animáció, jobban kiemelkedik"; "ha ráviszem oda, ha elviszem visszamegy"): while an object is lit
  // (a hover on it or its row, a keyboard focus on the row) it rises EMEL off the desk in EMEL_FEL_MS and four corner marks are drawn on the desk round where it stood; when it is
  // no longer lit it sets down in EMEL_LE_MS and the marks go. Where the life stands (reduced motion, the pause key, tier 2) nothing rises and the marks are there at once; when the life
  // starts again with an object lit, it rises from the desk (the lift's own progress stays 0 in the still form), and a cancelled flight sets everything down at once.
  const EMEL = 0.014
  const EMEL_FEL_MS = 220
  const EMEL_LE_MS = 180
  const SAROK_L = 0.03
  const reszCsop: Record<Resz, Object3D | undefined> = { weboldal: csomopont('laptop'), mernoki: csomopont('gep') }
  const csopY0: Record<Resz, number> = { weboldal: reszCsop.weboldal?.position.y ?? 0, mernoki: reszCsop.mernoki?.position.y ?? 0 }
  /** The lift's progress 0..1, the corner marks' progress 0..1, and the lift now in metres. */
  const emelK: Record<Resz, number> = { weboldal: 0, mernoki: 0 }
  const jelK: Record<Resz, number> = { weboldal: 0, mernoki: 0 }
  const emelY: Record<Resz, number> = { weboldal: 0, mernoki: 0 }
  const lepes = (v: number, cel: number, dt: number) => (cel > v ? Math.min(cel, v + dt / EMEL_FEL_MS) : Math.max(cel, v - dt / EMEL_LE_MS))
  /** Everything at rest at once (a cancelled flight, the back/forward cache). */
  function emelNyugszik() {
    for (const r of ['weboldal', 'mernoki'] as const) {
      emelK[r] = 0
      jelK[r] = 0
      emelY[r] = 0
      const csop = reszCsop[r]
      if (csop) csop.position.y = csopY0[r]
    }
    for (const s of sarokJelek) s.vonal.visible = false
    kabelAll(0, 0)
  }
  const sarokJelek = (['weboldal', 'mernoki'] as const).flatMap((resz) => {
    const csop = reszCsop[resz]
    if (!csop) return []
    csop.updateMatrixWorld(true)
    const inv = new Matrix4().copy(csop.matrixWorld).invert()
    const w = new Vector3()
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    csop.traverse((x) => {
      if (!(x instanceof Mesh) || !(testek.includes(x) || kepernyok.includes(x))) return
      const poz = x.geometry.attributes.position
      for (let i = 0; i < poz.count; i++) {
        w.fromBufferAttribute(poz, i).applyMatrix4(x.matrixWorld).applyMatrix4(inv)
        x0 = Math.min(x0, w.x); x1 = Math.max(x1, w.x); z0 = Math.min(z0, w.z); z1 = Math.max(z1, w.z)
      }
    })
    if (!isFinite(x0)) return []
    const pad = 0.014
    const sarkok = ([[x0 - pad, z0 - pad], [x1 + pad, z0 - pad], [x1 + pad, z1 + pad], [x0 - pad, z1 + pad]] as const).map(([x, z]) => new Vector3(x, 0, z).applyMatrix4(csop.matrixWorld).setY(0.0008))
    const m = new LineMaterial({ color: elSzin[resz], linewidth: 1.4, transparent: true, opacity: 0 })
    m.resolution.copy(vonalAnyagok[0].resolution)
    const geo = new LineSegmentsGeometry()
    const vonal = new LineSegments2(geo, m)
    vonal.renderOrder = -0.4
    vonal.visible = false
    scene.add(vonal)
    vonalAnyagok.push(m)
    return [{ resz, sarkok, m, vonal, hossz: -1 }]
  })
  const sarokPoz = new Float32Array(48)
  const sv = new Vector3()
  /** One frame of the pick-up; true while something changed. */
  function emelLep(dt: number, anim: boolean): boolean {
    let valt = false
    for (const r of ['weboldal', 'mernoki'] as const) {
      const cel = kiemelt === r ? 1 : 0
      const k0 = emelK[r]
      const j0 = jelK[r]
      emelK[r] = anim ? lepes(k0, cel, dt) : 0
      jelK[r] = anim ? lepes(j0, cel, dt) : cel
      const y = EMEL * lagy(emelK[r])
      if (emelK[r] !== k0 || jelK[r] !== j0 || y !== emelY[r]) {
        valt = true
        emelY[r] = y
        const csop = reszCsop[r]
        if (csop) csop.position.y = csopY0[r] + y
      }
    }
    for (const s of sarokJelek) {
      const k = jelK[s.resz]
      const repFade = repulesAllapot ? Math.max(0, 1 - lagyFok * 2.5) : 1
      s.vonal.visible = k > 0.001
      s.m.opacity = Math.min(1, k * 1.6) * 0.9 * repFade
      const hossz = SAROK_L * (anim ? lagy(k) : k > 0 ? 1 : 0)
      if (Math.abs(hossz - s.hossz) > 1e-6) {
        s.hossz = hossz
        let n = 0
        for (let i = 0; i < 4; i++) {
          const c = s.sarkok[i]
          for (const j of [(i + 1) % 4, (i + 3) % 4]) {
            sv.subVectors(s.sarkok[j], c).normalize().multiplyScalar(hossz).add(c)
            sarokPoz.set([c.x, c.y, c.z, sv.x, sv.y, sv.z], n)
            n += 6
          }
        }
        s.vonal.geometry.dispose()
        // a copy: setPositions keeps the array it is given (no copy), and both parts' marks are built from this one scratch array, often in the same frame
        s.vonal.geometry = new LineSegmentsGeometry().setPositions(sarokPoz.slice())
        valt = true
      }
    }
    return valt
  }

  // The cable's body: a plain line in each half's colour, as wide as the drawing's cable, with a plug in each machine. (Until 2026-12-30 the loose particles alone were the cable: a frayed string that
  // ended beside the machines.) The particles stay on it and carry the signal.
  const KABEL_VASTAG = 2.6 // CSS pixels
  const kabelResz = (['weboldal', 'mernoki'] as const).map((resz, i) => {
    const m = new LineMaterial({ color: elSzin[resz], linewidth: KABEL_VASTAG, transparent: true, opacity: 0 })
    const vonal = new LineSegments2(new LineSegmentsGeometry(), m)
    vonal.renderOrder = 2
    vonalAnyagok.push(m)
    const sarok = dugoSarkok(i ? csatG : csatL, i ? 'gep' : 'laptop')
    const dg = new BufferGeometry()
    dg.setAttribute('position', new Float32BufferAttribute(sarok.flat(), 3))
    dg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7])
    const dugo = new Mesh(dg, new MeshBasicMaterial({ color: elSzin[resz], side: DoubleSide, transparent: true, opacity: 0 }))
    dugo.renderOrder = 2
    // (scripts/allokep.mjs leaves the cable out of the part pages' stills by this name)
    vonal.name = dugo.name = 'kabel'
    scene.add(vonal, dugo)
    return { resz, m, vonal, dugo }
  })
  /** The cable's line and plugs with the machines lifted by these heights (metres). */
  function kabelAll(l: number, g: number) {
    const db = kabelPontok.length - 1
    const p = kabelPontok.map(([x, y, z], i) => { const [a, b] = kabelKoveti(i / db); return [x, y + a * l + b * g, z] })
    kabelResz.forEach(({ vonal, dugo }, i) => {
      const szakasz: number[] = []
      for (let k = (i * db) / 2; k < ((i + 1) * db) / 2; k++) szakasz.push(...p[k], ...p[k + 1])
      vonal.geometry.dispose()
      vonal.geometry = new LineSegmentsGeometry().setPositions(szakasz)
      dugo.position.y = i ? g : l
    })
    for (const { anyag, resz } of pontAnyagok) if (resz === 'kabel') anyag.uniforms.uEmel.value.set(l, g)
  }
  kabelAll(0, 0)
  /** A place on the cable as it lies now, its lifted ends too. */
  const kabelHely = (u: number, v: Vector3) => {
    const k = Math.min(1, Math.max(0, u))
    const [a, b] = kabelKoveti(k)
    jelUt.getPointAt(k, v)
    v.y += a * emelY.weboldal + b * emelY.mernoki
    return v
  }

  // The signal on the cable: a stream of particles (the old world's signal wave), brightest at the head, and the dot that runs on it.
  const folyamok: Points[] = []
  const folyam = (g0: number, g1: number, szinje: Resz) => {
    const hossz = jelUt.getLength() * (g1 - g0)
    const db = Math.round(hossz * 4200)
    const p = new Float32Array(db * 3), mr = new Float32Array(db), kz = new Float32Array(db * 3), ks = new Float32Array(db), uts = new Float32Array(db)
    const q = new Vector3()
    for (let i = 0; i < db; i++) {
      const t = g0 + (i / db) * (g1 - g0)
      uts[i] = t
      jelUt.getPointAt(t, q)
      p.set([q.x + (rnd() - 0.5) * 0.003, q.y + rnd() * 0.0025, q.z + (rnd() - 0.5) * 0.003], i * 3)
      kz.set([q.x, q.y, q.z], i * 3)
      mr[i] = 1.4 + rnd() * 2.4 * (0.3 + 0.7 * Math.sin(t * 9.0) ** 2)
    }
    const pg = new BufferGeometry()
    pg.setAttribute('position', new Float32BufferAttribute(p, 3))
    pg.setAttribute('kezdo', new Float32BufferAttribute(kz, 3))
    pg.setAttribute('kesl', new Float32BufferAttribute(ks, 1))
    pg.setAttribute('meret', new Float32BufferAttribute(mr, 1))
    pg.setAttribute('ut', new Float32BufferAttribute(uts, 1))
    const pts = new Points(pg, pontAnyag(szinje, 0.9, 'kabel'))
    pts.renderOrder = 3
    scene.add(pts)
    folyamok.push(pts)
  }
  folyam(0, 0.5, 'weboldal')
  folyam(0.5, 1, 'mernoki')
  const jelPont = new Mesh(new SphereGeometry(0.0075, 16, 12), new MeshBasicMaterial({ color: new Color(tollak.aranyForro) }))
  jelPont.renderOrder = 4
  jelPont.visible = false
  scene.add(jelPont)

  // ---- the view: fit the orthographic camera to the objects in both axes, in the box of the drawing it replaces
  const kozep = new Box3().setFromObject(gyoker).getCenter(new Vector3())
  kamera.lookAt(kozep)
  kamera.updateMatrixWorld()
  // The camera's resting pose, and the sway round it: the camera turns a few degrees round the desk's centre with the mouse (yaw to the sides, pitch up and down).
  const kamHely0 = kamera.position.clone()
  const kamForg0 = kamera.quaternion.clone()
  const FUGG = new Vector3(0, 1, 0)
  const VIZSZ = new Vector3(1, 0, 0).applyQuaternion(kamForg0).normalize()
  let kilX = 0
  let kilY = 0
  function kameraKileng() {
    const eltol = kamHely0.clone().sub(kozep)
    eltol.applyAxisAngle(FUGG, -kilX * KILENG_X)
    eltol.applyAxisAngle(VIZSZ, kilY * KILENG_Y)
    kamera.position.copy(kozep).add(eltol)
    kamera.lookAt(kozep)
    kamera.updateMatrixWorld()
  }
  /** The resting pose, for measuring the view (the fit never depends on the sway). */
  function kameraAlap() {
    kamera.position.copy(kamHely0)
    kamera.quaternion.copy(kamForg0)
    kamera.updateMatrixWorld()
  }
  const pontForras: Record<Resz, Vector3[]> = { weboldal: [], mernoki: [] }
  gyoker.traverse((x) => {
    if (!(x instanceof Mesh) || x.material === rács) return
    const poz = x.geometry.attributes.position
    const resz = reszAlatt(x)
    if (!poz || !resz || !testek.includes(x)) return
    const lepes = Math.max(1, Math.floor(poz.count / 500))
    for (let i = 0; i < poz.count; i += lepes) pontForras[resz].push(new Vector3().fromBufferAttribute(poz, i).applyMatrix4(x.matrixWorld))
  })
  const mindPont = Object.values(pontForras).flat()
  /** The box of some points in camera space: [x0, x1, y0, y1]. */
  function dobozKamera(pontok: Vector3[]): [number, number, number, number] {
    const inv = kamera.matrixWorldInverse
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    const v = new Vector3()
    for (const q of pontok) {
      v.copy(q).applyMatrix4(inv)
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
    }
    return [x0, x1, y0, y1]
  }
  // The frustum is a centre and a half-height; the width follows the canvas. The resting view fits all the objects; a flight blends it to one object's view.
  interface Nezet { cx: number; cy: number; fel: number }
  let alapNezet: Nezet = { cx: 0, cy: 0, fel: 1 }
  let celNezet: Nezet | null = null
  let aranyCanvas = 1
  let nyugvoSzel: [number, number] = [0, 0]
  /** The flight: the part, its progress 0..1 in time and the eased progress; null at rest. */
  let repulesAllapot: { resz: Resz; fok: number; irany: 1 | -1; haza?: boolean } | null = null
  let lagyFok = 0
  /** The flight is held at a moment (`repulAll`). */
  let repulesTart = false
  /** The sway when the flight began: it goes with the flight, so that the camera ends in its resting pose. */
  let repulesKil: [number, number] = [0, 0]
  const szet: Record<Resz, Szethuzas> = { weboldal: szethuzas('weboldal', gyoker, kamera), mernoki: szethuzas('mernoki', gyoker, kamera) }
  /** The box of the still on the stage. */
  const hova = (resz: Resz): Doboz => {
    const h = Math.min(tarolo.clientHeight, tarolo.clientWidth)
    return o.hova?.(resz) ?? { x: (tarolo.clientWidth - h) / 2, y: 0, w: h, h }
  }
  /** Where the signal's packet was when the flight began (it then runs on to the chosen part). */
  let repulesCsomag = 0
  function nezetAlkalmaz(n: Nezet) {
    kamera.left = n.cx - n.fel * aranyCanvas
    kamera.right = n.cx + n.fel * aranyCanvas
    kamera.top = n.cy + n.fel
    kamera.bottom = n.cy - n.fel
    kamera.updateProjectionMatrix()
  }
  function nezetKever(e: number): Nezet {
    if (!celNezet || e <= 0) return alapNezet
    return { cx: alapNezet.cx + (celNezet.cx - alapNezet.cx) * e, cy: alapNezet.cy + (celNezet.cy - alapNezet.cy) * e, fel: alapNezet.fel + (celNezet.fel - alapNezet.fel) * e }
  }
  /** The view in which the still's view stands in its own box on the stage. */
  function reszNezet(resz: Resz): Nezet {
    const { x, y, w, h } = hova(resz)
    const n = szet[resz].nezet
    const egyseg = h / (2 * n.fel) // CSS pixels to a unit
    return { cx: n.cx + (tarolo.clientWidth / 2 - x - w / 2) / egyseg, cy: n.cy - (tarolo.clientHeight / 2 - y - h / 2) / egyseg, fel: tarolo.clientHeight / 2 / egyseg }
  }
  /** Everything that follows the flight's progress: the view, the grid's window, how far the object is apart. (`nezet`: another view than the progress's own.) */
  function repulesAll(nezet = nezetKever(repulesAllapot ? lagyFok : 0), ablak = repulesAllapot ? lagyFok : 0) {
    nezetAlkalmaz(nezet)
    const w = tarolo.clientWidth, h = tarolo.clientHeight
    const c = ablak > 0 && repulesAllapot ? hova(repulesAllapot.resz) : { x: 0, y: 0, w, h }
    rács.uniforms.ablak.value.set((c.x / w) * ablak, (1 - (c.y + c.h) / h) * ablak, 1 + ((c.x + c.w) / w - 1) * ablak, 1 - (c.y / h) * ablak)
    for (const r of ['weboldal', 'mernoki'] as const) szet[r].all(repulesAllapot?.resz === r ? kameraLagy(Math.max(0, (haladas() - REPULES_SZET) / (1 - REPULES_SZET))) : 0)
  }
  /** The flight's own time 0..1 by its curve: on the way home from a landed flight the curve is turned round (it, too, starts at once and settles long). */
  const haladas = () => (repulesAllapot?.haza ? visszaIdo(lagyFok) : (repulesAllapot?.fok ?? 0))
  function meret() {
    const w = Math.max(1, tarolo.clientWidth)
    const h = Math.max(1, tarolo.clientHeight)
    renderer.setSize(w, h, false)
    rács.uniforms.felbontas.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio())
    aranyCanvas = w / h
    kameraAlap()
    let [x0, x1, y0, y1] = dobozKamera(mindPont)
    const nyugvo = [x0, x1]
    // The frame is the union of the resting pose and the sway's four extremes (the mouse in a corner of the window): nothing is pushed out of the frame by the sway, so no object
    // can sit cut off at the stage's edge (the owner's note of 2026-12-16: the machine hung half out of the stage). The margin comes on top.
    const [sx, sy] = [kilX, kilY]
    for (const [ax, ay] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      kilX = ax
      kilY = ay
      kameraKileng()
      const b = dobozKamera(mindPont)
      x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[1]); y0 = Math.min(y0, b[2]); y1 = Math.max(y1, b[3])
    }
    kilX = sx
    kilY = sy
    kameraAlap()
    alapNezet = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, fel: Math.max((y1 - y0) / 2, (x1 - x0) / 2 / aranyCanvas) * ALAP_RAHAGYAS }
    nyugvoSzel = nyugvo.map((x) => (((x - alapNezet.cx) / (alapNezet.fel * aranyCanvas) + 1) / 2) * w) as [number, number]
    if (celNezet && repulesAllapot) celNezet = reszNezet(repulesAllapot.resz)
    repulesAll()
    for (const m of vonalAnyagok) m.resolution.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio())
    if (kilX !== 0 || kilY !== 0) kameraKileng()
  }

  // ---- the balloons of the drawing (numbers as in the parts list), tied to a point on each object; the page's CSS styles them (.r-ballon, muhely.css)
  const NS = 'http://www.w3.org/2000/svg'
  const fedo = document.createElementNS(NS, 'svg')
  fedo.setAttribute('class', 'jelenet3d-ballonok')
  fedo.setAttribute('aria-hidden', 'true')
  tarolo.append(fedo)
  const ballonok = (Object.entries(o.ballonok) as [Resz, number][]).map(([resz, szam]) => {
    const g = document.createElementNS(NS, 'g')
    g.setAttribute('class', `r-ballon r-ballon-${resz}`)
    g.innerHTML = `<line class="r-mutato-vonal"/><circle class="r-mutato-pont" r="2.6"/><circle class="r-ballon-kor" r="16"/><text class="r-ballon-szam">${szam}</text>`
    fedo.append(g)
    const pont = horgony(`a_ballon_${resz}`)
    const eltol: [number, number] = resz === 'weboldal' ? [-48, -86] : resz === 'mernoki' ? [44, -86] : [80, -50]
    return { g, pont, eltol, resz, kor: [0, 0] as [number, number] }
  })
  // A balloon stays inside the scene's box: on a wide, low window the plotter stands high in the frame, and its balloon, 86 px above the anchor,
  // ran over the box's top edge into the header, under the Kapcsolat tag (the owner's report, 2026-12-16, at 1700 x 700 and 1536 x 730). Where the
  // balloon would cross the top (or a side), it turns round its anchor on the same leader length towards the side; past the box's side edge it turns
  // to the other side. The turn is continuous, so the sway and the flight move it without a jump.
  const BALLON_SZEL = 16 + 6
  function ballonPont(ax: number, ay: number, eltol: readonly [number, number], w: number): [number, number] {
    let bx = ax + eltol[0]
    let by = ay + eltol[1]
    if (by >= BALLON_SZEL && bx >= BALLON_SZEL && bx <= w - BALLON_SZEL) return [bx, by]
    const hossz = Math.hypot(eltol[0], eltol[1])
    by = Math.max(by, Math.min(BALLON_SZEL, ay))
    const dx = Math.sqrt(Math.max(0, hossz * hossz - (ay - by) * (ay - by)))
    const irany = Math.sign(eltol[0]) || 1
    bx = ax + irany * dx
    if (bx > w - BALLON_SZEL || bx < BALLON_SZEL) bx = ax - irany * dx
    return [Math.min(Math.max(bx, BALLON_SZEL), w - BALLON_SZEL), by]
  }
  /** How far the plotter's arm is from its rest (world): the balloon's point lies on the arm. */
  const karEltol = new Vector3()
  function ballonHely() {
    const w = tarolo.clientWidth
    const h = tarolo.clientHeight
    if (!w || !h) return // (the scene's cell is not shown: a window made narrow)
    fedo.setAttribute('viewBox', `0 0 ${w} ${h}`)
    if (o.kabelKozep) {
      const k = kabelHely(0.5, new Vector3()).project(kamera)
      o.kabelKozep(((k.x + 1) / 2) * w, ((1 - k.y) / 2) * h)
    }
    for (const b of ballonok) {
      const { g, pont, eltol, resz } = b
      // the ring is placed from the object's rest point, so a pick-up never moves it under the row's leader line (which is aimed once); only its own short line and the dot
      // on the object follow the lift and the arm
      const v0 = pont.clone().project(kamera)
      const [bx, by] = ballonPont(((v0.x + 1) / 2) * w, ((1 - v0.y) / 2) * h, eltol, w)
      b.kor = [bx, by]
      const v = pont.clone().setY(pont.y + emelY[resz])
      if (resz === 'mernoki') v.add(karEltol)
      v.project(kamera)
      const ax = ((v.x + 1) / 2) * w
      const ay = ((1 - v.y) / 2) * h
      const d = Math.hypot(ax - bx, ay - by) || 1
      const [vonal, kor1, kor2, szoveg] = g.children as unknown as SVGElement[]
      vonal.setAttribute('x1', String(bx + ((ax - bx) / d) * 16))
      vonal.setAttribute('y1', String(by + ((ay - by) / d) * 16))
      vonal.setAttribute('x2', String(ax))
      vonal.setAttribute('y2', String(ay))
      kor1.setAttribute('cx', String(ax))
      kor1.setAttribute('cy', String(ay))
      kor2.setAttribute('cx', String(bx))
      kor2.setAttribute('cy', String(by))
      szoveg.setAttribute('x', String(bx))
      szoveg.setAttribute('y', String(by + 1))
    }
  }
  meret()
  ballonHely()

  // Frames are drawn on demand: after a resize or a highlight, and every frame only while something moves (the arrival, a highlight, a flight, the signal) and the scene is on screen.
  let piszkos = true
  let latszik = true
  const figyelo = new ResizeObserver(() => {
    meret()
    ballonHely()
    piszkos = true
  })
  figyelo.observe(tarolo)
  const lato = new IntersectionObserver((e) => {
    latszik = e.some((x) => x.isIntersecting)
    piszkos = true
  })
  lato.observe(tarolo)

  // ---- highlight: the chosen part's particles and outline get brighter in 200 ms, the others fade (DESIGN.md section 4)
  const FENY = { alap: 0.9, ki: 1.35, be: 0.3 }
  const cel: Record<Resz, number> = { weboldal: FENY.alap, mernoki: FENY.alap }
  const mostani: Record<Resz, number> = { weboldal: FENY.alap, mernoki: FENY.alap }
  let kiemelt: Resz | '' = ''
  /** How far each part has arrived 0..1: the arrival's own progress at the start, and in a flight the other parts run back to 0 (their particles onto the cable). */
  const epR: Record<Resz, number> = { weboldal: 1, mernoki: 1 }
  /** A leaving object goes as one (owner 2026-12-17): its body, outline, footprint and screen fade in one window while its particles start for the cable together. */
  function egyAblak(e: number) {
    return Math.min(1, Math.max(0, (e - 0.45) / 0.4))
  }
  function alkalmaz() {
    for (const r of ['weboldal', 'mernoki'] as const) {
      reszPont[r].uniforms.fenyero.value = mostani[r]
      const k = kontur[r].el
      const arany = mostani[r] / FENY.alap
      k.opacity = Math.min(1, 0.8 * arany)
      k.linewidth = r === kiemelt ? 1.4 : 1.0
    }
    for (const t of talpok) t.m.opacity = t.alap * Math.min(1, mostani[t.resz] / FENY.alap)
    // in a flight the other objects' screens leave with their particles: a screen is a picture, so it fades by its opacity (a transparent material from the start, so that the opacity always counts)
    for (const k of kepernyok) {
      const r: Resz = k.name.startsWith('l_') ? 'weboldal' : 'mernoki'
      const m = k.material as MeshBasicMaterial
      const op = repulesAllapot ? egyAblak(epR[r]) : 1
      m.opacity = op
    }
  }
  /** The part to light when the flight is over: what the page or the pointer asked for meanwhile. */
  let jelolUtan: Resz | '' = ''
  /** The pointer's last move over the scene during the flight: what is under it is asked when the scene stands still again. */
  let mozgasUtan: PointerEvent | null = null
  function jelol(resz: Resz | '') {
    jelolUtan = resz
    if (repulesAllapot) return
    // the plotter's pen dips when the plotter is lit (a hover on it or its row, a keyboard focus on the row)
    if (resz === 'mernoki' && kiemelt !== 'mernoki' && toll) tollKeres = true
    kiemelt = resz
    for (const r of ['weboldal', 'mernoki'] as const) cel[r] = !resz ? FENY.alap : r === resz ? FENY.ki : FENY.be
    vaszon.style.cursor = resz ? 'pointer' : ''
    piszkos = true
  }

  // ---- the pointer: hovering an object lights it, a click opens its part
  // An object answers on its whole outline, the gaps between the plotter's arm and its sheet too, and on its numbered balloon. (Until 2026-12-22 a ray was cast against the model's triangles: a click
  // through a gap did nothing.) The outlines of the two objects do not overlap on the stage.
  const resze = (r: Resz) => szelsok([...testek, ...kepernyok].filter((h) => reszAlatt(h) === r))
  const szelsoPont = { weboldal: resze('weboldal'), mernoki: resze('mernoki') }
  const talalat = (e: MouseEvent): Resz | '' => {
    const r = vaszon.getBoundingClientRect()
    const [x, y] = [e.clientX - r.left, e.clientY - r.top]
    for (const { resz, kor } of ballonok) if (Math.hypot(kor[0] - x, kor[1] - y) <= BALLON_SZEL) return resz
    const q = new Vector3()
    for (const resz of ['weboldal', 'mernoki'] as const) {
      const kep = szelsoPont[resz].map((p) => {
        q.copy(p).project(kamera)
        return { x: ((q.x + 1) / 2) * r.width, y: ((1 - q.y) / 2) * r.height }
      })
      if (burkonBelul(kep, x, y, 6)) return resz
    }
    return ''
  }
  /** The part under the pointer, as last told to the page: its row lights with it. */
  let alatta: Resz | '' = ''
  const alattaLesz = (resz: Resz | '') => {
    if (resz === alatta) return
    alatta = resz
    o.alatta?.(resz)
  }
  const mozgas = (e: PointerEvent) => {
    mozgasUtan = repulesAllapot ? e : null
    if (repulesAllapot) return
    const r = talalat(e)
    if (r !== kiemelt) jelol(r)
    alattaLesz(r)
  }
  const kattintas = (e: MouseEvent) => {
    const r = talalat(e)
    if (r) o.valaszt(r, e)
    else if (kulonCsomag < 0 && eletBe && kabelKozel(e.clientX, e.clientY)) {
      // hidden (owner 2026-12-17): a click on the cable sends one more packet along it (KULON_MS, faster than the signal); the objects wake as it passes, as for the signal
      kulonCsomag = 0
      piszkos = true
    }
  }
  /** A point of the cable on the screen, in window CSS pixels. */
  const ablakban = (v: Vector3) => {
    const r = vaszon.getBoundingClientRect()
    const q = v.project(kamera)
    return { x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height }
  }
  const kabelPont = (u: number) => ablakban(kabelHely(u, new Vector3()))
  /** Whether a point of the window is within 12 px of the cable on the screen. */
  const kabelKozel = (x: number, y: number) => {
    for (let i = 0; i <= 80; i++) {
      const p = kabelPont(i / 80)
      if (Math.hypot(p.x - x, p.y - y) < 12) return true
    }
    return false
  }
  vaszon.addEventListener('pointermove', mozgas)
  vaszon.addEventListener('pointerleave', () => {
    mozgasUtan = null
    jelol('')
    alattaLesz('')
  })
  vaszon.addEventListener('click', kattintas)

  // ---- the flight (DESIGN.md section 4): the camera goes to the still's view, so that the object ends in the place, the size and the exploded view of the part page's picture; on the way the
  // others drop to REPULES_HALVANY and run back onto the cable, which then goes too. The navigation is the page's own timer.
  function repul(resz: Resz) {
    if (szint >= 2) return
    // (a flight home from the other part is cut short: a new one starts at the desk)
    if (repulesAllapot && repulesAllapot.resz !== resz) visszaall(true)
    if (!repulesAllapot) {
      repulesCsomag = jelHely()
      repulesKil = [kilX, kilY]
    }
    repulesAllapot = { resz, fok: repulesAllapot ? visszaIdo(lagyFok) : 0, irany: 1 }
    repulesTart = false
    celNezet = reszNezet(resz)
    erk = 1
    kiemelt = resz
    mozgasUtan = null
    for (const r of ['weboldal', 'mernoki'] as const) cel[r] = r === resz ? FENY.ki : REPULES_HALVANY
    vaszon.style.cursor = ''
    tarolo.classList.add('repul')
    piszkos = true
  }
  function repulesVege() {
    repulesAllapot = null
    repulesTart = false
    celNezet = null
    lagyFok = 0
    tarolo.classList.remove('repul')
    repulesAll()
    ballonHely()
    if (mozgasUtan) mozgas(mozgasUtan)
    else if (jelolUtan) jelol(jelolUtan)
    o.ballonMozdult?.()
  }
  function visszaall(azonnal = false) {
    if (!repulesAllapot) return
    kiemelt = ''
    for (const r of ['weboldal', 'mernoki'] as const) cel[r] = FENY.alap
    if (azonnal) {
      for (const r of ['weboldal', 'mernoki'] as const) mostani[r] = FENY.alap
      emelNyugszik()
      repulesVege()
    } else repulesAllapot.irany = -1
    piszkos = true
  }
  /** Puts the scene to where a flight to the part ends (or to a moment on the way), with nothing left in motion. */
  function repulesHelyre(resz: Resz, fok: number) {
    repulesAllapot = { resz, fok, irany: 1 }
    celNezet = reszNezet(resz)
    lagyFok = kameraLagy(fok)
    repulesKil = [0, 0]
    kilX = kilY = 0
    kameraAlap()
    erk = 1
    kiemelt = ''
    for (const r of ['weboldal', 'mernoki'] as const) mostani[r] = cel[r] = r === resz ? FENY.alap : REPULES_HALVANY
    emelNyugszik()
    tarolo.classList.add('repul')
    repulesAll()
    reszekAll()
    ballonHely()
  }
  function haza(resz: Resz, indul?: Promise<unknown>) {
    atadVege()
    jelolUtan = ''
    mozgasUtan = null
    if (szint >= 2 || !eletHat()) return visszaall(true)
    repulesHelyre(resz, 1)
    repulesAllapot = { resz, fok: 1, irany: -1, haza: true }
    for (const r of ['weboldal', 'mernoki'] as const) cel[r] = FENY.alap
    elozo = performance.now()
    renderer.render(scene, kamera)
    if (!indul) return
    repulesTart = true
    const el = () => {
      if (repulesAllapot?.haza) repulesTart = false
    }
    void indul.then(el, el)
    setTimeout(el, 400)
  }

  // ---- quality tiers (DESIGN.md section 4a). The meter looks at the gaps between frames drawn one after the other; two bad windows in a row step one tier down, only down,
  // only at rest (no flight, no highlight in motion). The tier lives in memory: nothing is stored, so the privacy notice stays as it is.
  let szint: Szint = 0
  const reszPontok: Points[] = []
  gyoker.traverse((x) => {
    if (x instanceof Points) reszPontok.push(x)
  })
  const hezag: number[] = []
  let eldobott = 0
  let rosszAblak = 0
  let leggyorsabb = Infinity
  let lepesre = false
  function szintBe(ms: number) {
    if (szint >= 2 || !(ms > 0)) return
    if (eldobott < MERO_ELDOB) {
      eldobott++
      return
    }
    if (ms > 100) return
    leggyorsabb = Math.min(leggyorsabb, ms)
    hezag.push(ms)
    if (hezag.length < MERO_ABLAK) return
    const rendezett = [...hezag].sort((a, b) => a - b)
    const kozep = rendezett[Math.floor(rendezett.length / 2)]
    hezag.length = 0
    // The threshold follows the display: a screen that refreshes (or is held) at 30 fps gaps at 33 ms, which is not slow; slow is clearly more than the display's own gap
    // and clearly under 25 fps.
    const kijelzo = Math.min(34, Math.max(8, rendezett[Math.floor(rendezett.length / 4)]))
    const rossz = kozep > Math.max(1.6 * kijelzo, 40)
    rosszAblak = rossz ? rosszAblak + 1 : 0
    if (rosszAblak >= 2) {
      rosszAblak = 0
      lepesre = true
    }
  }
  function szintLep() {
    lepesre = false
    szint = (szint + 1) as Szint
    eldobott = 0
    hezag.length = 0
    if (szint === 1) {
      renderer.setPixelRatio(1)
      for (const p of pontAnyagok) p.anyag.uniforms.pr.value = 1
      por.material.uniforms.pr.value = 1
      for (const p of reszPontok) p.geometry.setDrawRange(0, Math.floor(p.geometry.attributes.position.count / 2))
      meret()
      ballonHely()
    }
    piszkos = true
    o.szintValt?.(szint)
  }
  // A lost WebGL context is tier 3 at once: the drawing and the links take over.
  vaszon.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    szint = 3
    o.szintValt?.(3)
  })

  // ---- the ambient life (DESIGN.md sections 3c and 4). Dust: a few specks rise slowly through the air above the desk, drawn in the page's label colour as sharp points (no blur, no glow); the
  // shader moves them, the CPU does nothing. Sway: the camera follows the mouse a few degrees, eased over KILENG_IDO ms. Both stand from tier 1 down and under reduced motion.
  const porPoz = new Float32Array(POR_DB * 3)
  const porMeret = new Float32Array(POR_DB)
  for (let i = 0; i < POR_DB; i++) {
    porPoz.set([(rnd() - 0.5) * 1.9, rnd(), (rnd() - 0.5) * 1.9], i * 3)
    porMeret[i] = 0.8 + rnd() * 1.4
  }
  const porGeo = new BufferGeometry()
  porGeo.setAttribute('position', new Float32BufferAttribute(porPoz, 3))
  porGeo.setAttribute('meret', new Float32BufferAttribute(porMeret, 1))
  const por = new Points(
    porGeo,
    new ShaderMaterial({
      uniforms: { szin: { value: new Color(tollak.halvany) }, uT: { value: 0 }, uKi: { value: 1 }, pr: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float meret; uniform float uT; uniform float uKi; uniform float pr; varying float vA;
        void main(){
          vec3 p = position;
          float sp = 0.012 + meret * 0.006;
          p.y = fract(p.y + uT * sp) * 1.25;
          p.x += 0.04 * sin(uT * 0.4 + position.z * 7.0);
          p.z += 0.04 * cos(uT * 0.33 + position.x * 5.0);
          vA = smoothstep(0.0, 0.12, p.y) * (1.0 - smoothstep(0.85, 1.25, p.y)) * 0.95 * uKi;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          float d0 = meret * pr * 1.7, d1 = max(d0, ${PONT_MIN.toFixed(1)});
          vA *= d0 * d0 / (d1 * d1);
          gl_PointSize = d1;
        }`,
      fragmentShader: `uniform vec3 szin; varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(szin, (1.0 - smoothstep(0.7, 1.0, d)) * vA);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    }),
  ) as Points<BufferGeometry, ShaderMaterial>
  por.renderOrder = 0
  por.visible = false
  por.frustumCulled = false
  scene.add(por)
  // the pointer, as a place on the screen -1..1 (a mouse or a pen; a finger does not sway the camera)
  let ptrX = 0
  let ptrY = 0
  const ptrMozog = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    ptrX = (e.clientX / Math.max(1, innerWidth)) * 2 - 1
    ptrY = (e.clientY / Math.max(1, innerHeight)) * 2 - 1
  }
  addEventListener('pointermove', ptrMozog, { passive: true })
  // the last input (pointer, key, wheel, scroll) or the end of the last pen motion: the idle calibration waits for TETLEN_MS of neither
  let utolsoBe = performance.now()
  const bemenet = () => { utolsoBe = performance.now() }
  for (const n of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'] as const) addEventListener(n, bemenet, { passive: true })
  // ---- the workbench at work (DESIGN.md section 3c, motion 13, the owner's pick of 2026-12-21; it took the place of motion 10, the last arrow's draw): when the scene has arrived the laptop
  // types its page's source, sketches the page and turns it into the finished page, and the plotter's arm carries the pen over the sheet while the plan appears under it; once, at the same time,
  // about 3 s. The timing is shared with the line drawing (src/site/asztal/epul.ts). Either half plays again when the page asks for it (`jatszd`: a mouse resting on the part's row). A light on the plotter
  // dips the pen once onto the paper and lifts it (200 ms). Where the life stands (reduced motion, the pause key, tier 2 and down) the page and the plan are finished and the pen rests lifted at
  // the last arrow's end: the still form, which is also the model's own pose. A still scene never draws a motion.
  const KOPP_MS = 200
  /** Hidden (owner 2026-12-17, "más apró itt-ott animációkat is rejts el"): after TETLEN_MS with no input the plotter homes once, as a real one does: the arm runs back to the left end
   *  with the pen lifted, taps the pen once there and returns to the finished drawing (KALIB_MS, once a visit). */
  const KALIB_MS = 1700
  const TETLEN_MS = 25000
  let kalibVolt = false
  let kalibKeres = false
  /** A light, a flight or a dip request that comes during the homing cuts it short without a jump: the arm eases straight back from where it is (kalibTol, NaN while the
   *  homing runs its own course) to rest in KALIB_VISSZA_MS, the pen lifting in its first third. kalibX is the arm's place now. */
  const KALIB_VISSZA_MS = 300
  let kalibTol = NaN
  let kalibX: number = TERV.nyug
  /** How far the pen was down when the homing was cut short (in its tap): it lifts along the return, not in one frame. */
  let kalibLe = 0
  /** The homing's left end, picture pixels along the sheet. */
  const KALIB_BAL = 738
  /** The most a pen motion moves on in one frame: on slow frames (a busy machine, a software renderer: CI saw over 200 ms) the 200 ms dip would start and end between two frames and
   *  never be seen, so a motion goes at least four frames, slower there, never skipped. At 60 fps a frame moves the dip on by 0.08 and the draw by 0.03, so this never binds. */
  const TOLL_LEPES = 0.34
  /** The most a play moves on in one frame, ms (a slow frame slows it, nothing is skipped), and the time in which a flight has the rest of its part's play finished: the page leaves REPULES_MS after
   *  the pick, and the part page's still shows the finished object. */
  const JATEK_LEPES = 64
  const SIET_MS = 220
  let tollKeres = false
  let tollKezd = -1
  let tollFajta: 'rajz' | 'kopp' | 'kalib' = 'rajz'
  /** The plan's own time (epul.ts, TERV_MS) while it is drawn, and how many times faster it runs (a flight). */
  let tervMs = TERV_URES_MS
  let tervSiet = 1
  let tervKesz = false
  let tervKeres = false
  let tollDb = 0
  let tollFok = 0
  let tollLe = 0
  let takaroLatszik = false
  /** A corner of a picture's quad from its uv (uv 0,0 is the picture's top left), in the quad's own (quantised) space. */
  const sarok = ({ geometry: { attributes: { position: p, uv } } }: Mesh, u: number, v: number) => {
    for (let i = 0; i < p.count; i++) if (Math.abs(uv.getX(i) - u) < 1e-3 && Math.abs(uv.getY(i) - v) < 1e-3) return new Vector3().fromBufferAttribute(p, i)
    return null
  }
  const toll = (() => {
    const lap = kepernyok.find((k) => k.name === 'g_lap')
    const szan = csomopont('g_szan')
    const tollTest = csomopont('g_toll') as Mesh | undefined
    const lapAnyag = lap?.material as MeshBasicMaterial | undefined
    if (!lap || !szan || !tollTest || !lapAnyag?.map) return null
    const o0 = sarok(lap, 0, 0)
    const u1 = sarok(lap, 1, 0)
    const v1 = sarok(lap, 0, 1)
    if (!o0 || !u1 || !v1) return null
    // the same in the plotter group's space, where the moving parts' nodes sit (each part's node carries its mesh quantisation's offset and scale, so the parts move from where they are)
    for (const x of [lap, szan, tollTest]) x.updateMatrix()
    const csop = (v: Vector3) => v.clone().applyMatrix4(lap.matrix)
    const euCs = csop(u1).sub(csop(o0))
    const fel = euCs.clone().cross(csop(v1).sub(csop(o0))).normalize()
    if (fel.y < 0) fel.negate()
    // the pen's lift: the gap between its tip (lifted in the model) and the sheet
    tollTest.geometry.computeBoundingBox()
    const hegy = tollTest.geometry.boundingBox!.clone().applyMatrix4(tollTest.matrix)
    const emel = Math.max(0, hegy.min.clone().sub(csop(o0)).dot(fel))
    const szan0 = szan.position.clone()
    const toll0 = tollTest.position.clone()
    // The blank paper lives in the sheet's own material: inside its box (uv; from its moving left edge) the picture is read at a point of its own empty paper. One layer,
    // so the sheet fades in a flight as a whole and the hidden plan never shows through (the review of 2026-12-17: a second, transparent quad over it let it through at a(1-a)).
    // The texture is read with the true uv's gradients, so the jump at the edge picks no wrong mip level.
    const takarU = { value: new Vector4(1, 0, 0, 0) }
    const takarE = { value: 0 }
    const uresU = { value: new Vector2((TERV.ures.x + TERV.ures.w / 2) / TERV.w, (TERV.ures.y + TERV.ures.h / 2) / TERV.h) }
    const forgat = new Matrix3().setFromMatrix4(lap.parent!.matrixWorld)
    lapAnyag.onBeforeCompile = (sh) => {
      sh.uniforms.uTakar = takarU
      sh.uniforms.uTakarE = takarE
      sh.uniforms.uUres = uresU
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', 'uniform vec4 uTakar;\nuniform float uTakarE;\nuniform vec2 uUres;\nvoid main() {')
        .replace(
          '#include <map_fragment>',
          [
            '#ifdef USE_MAP',
            '  vec2 lapDx = dFdx(vMapUv), lapDy = dFdy(vMapUv);',
            '  bool ures = vMapUv.x <= uTakar.y && vMapUv.y >= uTakar.z && vMapUv.y <= uTakar.w;',
            // the moving edge goes over one screen pixel, so it glides and does not step along the sheet's slant
            '  float szel = clamp((vMapUv.x - uTakar.x) / max(length(vec2(lapDx.x, lapDy.x)), 1e-6) + 0.5, 0.0, 1.0);',
            '  diffuseColor *= mix(textureGrad(map, vMapUv, lapDx, lapDy), textureGrad(map, uUres, lapDx, lapDy), ures ? uTakarE * szel : 0.0);',
            '#endif',
          ].join('\n'),
        )
    }
    lapAnyag.customProgramCacheKey = () => 'g_lap-takaro'
    lapAnyag.needsUpdate = true
    // a sheet lying flat is seen at a steep angle: without anisotropic filtering its thin lines bead and blur (the review of 2026-12-17)
    lapAnyag.map.anisotropy = renderer.capabilities.getMaxAnisotropy()
    const eltol = new Vector3()
    return {
      /** The pen's place along the sheet (picture pixels; TERV.nyug is the rest) and how far it is down (0 lifted, 1 on the paper). */
      poz(x: number, le: number) {
        eltol.copy(euCs).multiplyScalar((x - TERV.nyug) / TERV.w)
        szan.position.copy(szan0).add(eltol)
        tollTest.position.copy(toll0).add(eltol).addScaledVector(fel, -emel * le)
        karEltol.copy(eltol).applyMatrix3(forgat)
        tollLe = le
      },
      /** Blank paper from x (picture pixels) to the plan's right end, `ero` strong; or none. */
      takar(x: number | null, ero = 1) {
        takaroLatszik = x !== null && x < TERV.jobb && ero > 0
        takarE.value = takaroLatszik ? ero : 0
        if (takaroLatszik) takarU.value.set(x! / TERV.w, TERV.jobb / TERV.w, TERV.y0 / TERV.h, TERV.y1 / TERV.h)
      },
    }
  })()
  /** The finished drawing, the pen at rest (the still form). */
  const tollNyugszik = () => {
    if (!toll) return
    // the idle wait counts from the end of the last pen motion too, so the homing never follows the draw closely
    utolsoBe = Math.max(utolsoBe, performance.now())
    kalibTol = NaN
    kalibX = TERV.nyug
    tervKesz = true
    tervSiet = 1
    tollKezd = -1
    tollFok = 0
    toll.poz(TERV.nyug, 0)
    toll.takar(null)
    ballonHely()
  }
  /** The plan's draw at its time `ms` (epul.ts). */
  const tervAll = (ms: number) => {
    if (!toll) return
    const a = tervAllapot(ms)
    toll.poz(a.toll, a.le)
    toll.takar(a.tinta, a.takar)
  }
  /** Is the plotter's arm on its way (the plan's draw, the homing; a dip moves the pen alone)? */
  const karMegy = () => (fagy.mernoki ? karFagy : tollKezd >= 0 && tollFajta !== 'kopp')
  let karFagy = false
  /** A half held still at a time (pictures and tests). */
  const fagy: Record<Resz, boolean> = { weboldal: false, mernoki: false }

  // the laptop's screen: the same cover in its own material. The picture is read from its own blank ground where the source is not typed yet and the page's pieces have not come, and the
  // wireframe's outlines are drawn over it in the web part's colour. At rest the picture is read as it is.
  let kepMs = KEP_URES_MS
  let kepSiet = 1
  let kepKesz = false
  let kepFut = false
  let kepKeres = false
  let kepDb = 0
  const kepernyo = (() => {
    const lap = kepernyok.find((k) => k.name === 'l_kepernyo')
    const anyag = lap?.material as MeshBasicMaterial | undefined
    if (!anyag?.map) return null
    const n = KEP.elemek.length
    // the page's own picture over the model's (the same size, so the play's boxes are the same)
    const elo = o.kepernyo ? new CanvasTexture(o.kepernyo) : null
    if (elo) {
      elo.flipY = false
      elo.colorSpace = SRGBColorSpace
      elo.anisotropy = renderer.capabilities.getMaxAnisotropy()
    }
    const u = {
      uElo: { value: elo },
      uEloE: { value: elo ? 1 : 0 },
      uFut: { value: false },
      /** The cover's strength, the row being typed (its top and the typed part's right edge) and the right half's ground. */
      uTakarE: { value: 0 },
      uSor: { value: new Vector2() },
      uAlap: { value: 1 },
      uKurzor: { value: new Vector3() },
      uElem: { value: KEP.elemek.map((e) => new Vector4(e.x, e.y, e.x + e.w, e.y + e.h)) },
      uElemE: { value: KEP.elemek.map(() => 1) },
      uVaz: { value: KEP.elemek.map(() => 0) },
      uVazE: { value: 0 },
      uVazSzin: { value: jelPont.material.color },
    }
    const f = (x: number) => x.toFixed(2)
    const { bal, jobb, ures, kod, kurzor: k } = KEP
    anyag.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u)
      sh.fragmentShader = sh.fragmentShader
        .replace(
          'void main() {',
          `uniform sampler2D uElo;
uniform float uEloE;
uniform bool uFut;
uniform float uTakarE, uAlap, uVazE;
uniform vec2 uSor;
uniform vec3 uKurzor, uVazSzin;
uniform vec4 uElem[${n}];
uniform float uElemE[${n}], uVaz[${n}];
vec4 kepbol(vec2 uv, vec2 dx, vec2 dy) {
  vec4 a = textureGrad(map, uv, dx, dy);
  return uEloE > 0.0 ? mix(a, textureGrad(uElo, uv, dx, dy), uEloE) : a;
}
void main() {`,
        )
        .replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
  vec2 kepDx = dFdx(vMapUv), kepDy = dFdy(vMapUv);
  vec4 kep = kepbol(vMapUv, kepDx, kepDy);
  if (uFut) {
    const vec2 meret = vec2(${f(KEP.w)}, ${f(KEP.h)});
    vec2 p = vMapUv * meret;
    float t = 0.0;
    if (p.y > ${f(bal.y)} && p.x < ${f(bal.x + bal.w)}) {
      if (p.y > uSor.y && (p.y > uSor.y + ${f(kod.sor)} || p.x > uSor.x)) t = uTakarE;
    } else if (p.y > ${f(jobb.y)} && p.x > ${f(jobb.x)}) {
      t = uTakarE * (1.0 - uAlap);
      for (int i = 0; i < ${n}; i++) if (all(greaterThan(p, uElem[i].xy)) && all(lessThan(p, uElem[i].zw))) t *= 1.0 - uElemE[i];
    }
    kep = mix(kep, kepbol(vec2(${f(ures.x + ures.w / 2)}, ${f(ures.y + ures.h / 2)}) / meret, kepDx, kepDy), t);
    vec2 q = p - uKurzor.xy;
    if (uKurzor.z > 0.0 && q.x > 0.0 && q.y > 0.0 && q.x < ${f(k.w)} && q.y < ${f(k.h)}) kep = mix(kep, kepbol((q + vec2(${f(k.x)}, ${f(k.y)})) / meret, kepDx, kepDy), uKurzor.z);
    if (uVazE > 0.0) {
      // an outline a little over one screen pixel wide or 6 of the picture's, whichever is more, drawn from left to right (nothing of it before its time)
      float pix = length(vec2(dFdx(p.y), dFdy(p.y)));
      float fel = max(3.0, 0.6 * pix);
      for (int i = 0; i < ${n}; i++) {
        vec2 fm = (uElem[i].zw - uElem[i].xy) * 0.5;
        vec2 d = abs(p - uElem[i].xy - fm) - fm;
        float v = clamp((fel - abs(max(d.x, d.y))) / pix + 0.5, 0.0, 1.0);
        if (uVaz[i] > 0.0 && p.x < uElem[i].x - fel - pix + 2.0 * (fm.x + fel + pix) * uVaz[i]) kep.rgb = mix(kep.rgb, uVazSzin, v * uVazE);
      }
    }
  }
  diffuseColor *= kep;
#endif`,
        )
    }
    // the same as for the sheet: the small rows of the source bead and shimmer without it when the camera sways
    anyag.map.anisotropy = renderer.capabilities.getMaxAnisotropy()
    anyag.customProgramCacheKey = () => 'l_kepernyo-epul'
    anyag.needsUpdate = true
    return {
      all(ms: number) {
        const a = kepAllapot(ms)
        u.uFut.value = true
        u.uTakarE.value = a.takar
        u.uSor.value.set(a.x, kod.y + a.sor * kod.sor)
        u.uAlap.value = a.alap
        if (a.kurzor) u.uKurzor.value.set(a.kurzor.x, a.kurzor.y, a.takar)
        else u.uKurzor.value.z = 0
        a.elemek.forEach((e, i) => { u.uElemE.value[i] = e })
        a.vaz.forEach((e, i) => { u.uVaz.value[i] = e })
        u.uVazE.value = a.vazEro
      },
      kesz() {
        u.uFut.value = false
      },
      friss() {
        if (elo) elo.needsUpdate = true
      },
      /** How much of the page's picture shows over the model's own. */
      elo(e: number) {
        if (elo) u.uEloE.value = e
      },
      leall: () => elo?.dispose(),
    }
  })()
  /** The finished page on the laptop (the still form). */
  const kepNyugszik = () => {
    kepKesz = true
    kepFut = false
    kepSiet = 1
    kepernyo?.kesz()
  }
  /** The part's place on the cable in the signal's run, for the packet and the wake of each object; per frame from the loop. */
  const eletUniform = (be: boolean, idoMp: number, csomag: number, eletSzint: number) => {
    const T = idoMp / 1000
    por.visible = be && eletSzint === 0
    por.material.uniforms.uT.value = T
    const hullam = (u0: number, w = 0.075) => Math.exp(-((csomag - u0) ** 2) / (2 * w * w))
    for (const p of pontAnyagok) {
      const u = p.anyag.uniforms
      u.uT.value = T
      u.uTw.value = be ? 0.34 * (1 - (repulesAllapot ? lagyFok : 0)) : 0
      if (p.resz === 'kabel') {
        u.uCom.value = be ? 1 : 0
        u.uP.value = csomag
        u.uVissza.value = vissza() && !repulesAllapot ? 1 : 0
        u.uP2.value = be ? kulonCsomag : -1
      }
    }
    for (const r of ['weboldal', 'mernoki'] as const) {
      let ebred = be ? hullam(CSOMAG_HELY[r]) : 0
      if (be && kulonCsomag >= 0) ebred = Math.max(ebred, Math.exp(-((kulonCsomag - CSOMAG_HELY[r]) ** 2) / (2 * 0.075 * 0.075)))
      // in a flight the chosen part flashes once as the packet arrives
      if (be && repulesAllapot?.resz === r) ebred = Math.max(ebred, 1.4 * Math.sin(Math.PI * Math.min(1, Math.max(0, (lagyFok - 0.55) / 0.45))))
      reszPont[r].uniforms.uWake.value = ebred
    }
  }
  let eletBe = false
  /** The extra packet a click on the cable sends: its head on the cable 0..1, -1 when there is none. */
  let kulonCsomag = -1
  const KULON_MS = 1400

  // ---- the loop
  const idok: number[] = []
  let elozo = performance.now()
  /** The signal's round: 0 to 1 the question runs from the laptop to the plotter, 1 to 2 the answer comes back. */
  let t = 0.08
  const vissza = () => t > 1
  const jelHely = () => (vissza() ? 2 - t : t)
  let megallt = false
  let rajzolt = 0
  let elozoRajzolt = false
  const eletHat = o.elet ?? o.mozoghat
  const mozgasKezd = eletHat()
  // the sheet and the laptop's screen start blank where the life runs, finished where it stands
  if (mozgasKezd) {
    tervAll(tervMs)
    kepernyo?.all(kepMs)
    ballonHely()
  } else {
    tollNyugszik()
    kepNyugszik()
  }
  // The arrival runs only where motion is allowed (reduced motion and the pause key start in the finished state).
  let erk = mozgasKezd ? 0 : 1
  let fagyott: number | null = null
  for (const p of pontAnyagok) p.anyag.uniforms.erk.value = erk
  const elFelirat = (e: number) => Math.max(0, (e - 0.55) / 0.45)
  kitoltes.opacity = erk >= 1 ? 1 : 0
  for (const k of Object.values(kitR)) k.opacity = kitoltes.opacity
  alkalmaz()
  /** Each part's own look, and the cable's, at the arrival's and the flight's progress. */
  function reszekAll() {
    // each part's arrival: the same for both at the start; in a flight the other parts' particles run back onto the cable and their bodies, outlines and screens go with them
    epR.weboldal = epR.mernoki = erk
    if (repulesAllapot) for (const r of ['weboldal', 'mernoki'] as const) if (r !== repulesAllapot.resz) epR[r] = Math.max(0, 1 - lagyFok * 1.2)
    alkalmaz()
    kepernyo?.elo(repulesAllapot?.resz === 'weboldal' ? 1 - Math.min(1, Math.max(0, (lagyFok - 0.15) / 0.5)) : 1)
    // the still shows the object alone: the cable, the grains that ran back onto it and the dust go before the flight ends
    const ki = repulesAllapot ? 1 - lagy(Math.min(1, Math.max(0, (lagyFok - 0.4) / 0.5))) : 1
    for (const p of pontAnyagok) if (p.resz === 'kabel') p.anyag.uniforms.uKi.value = ki
    for (const { m, dugo } of kabelResz) m.opacity = (dugo.material as MeshBasicMaterial).opacity = ki * Math.min(1, erk / 0.4)
    por.material.uniforms.uKi.value = ki
    for (const r of ['weboldal', 'mernoki'] as const) {
      reszPont[r].uniforms.erk.value = epR[r]
      const tavozik = !!repulesAllapot && r !== repulesAllapot.resz
      reszPont[r].uniforms.uEgy.value = tavozik ? 1 : 0
      kitR[r].opacity = tavozik ? egyAblak(epR[r]) : Math.min(1, Math.max(0, (epR[r] - 0.3) / 0.45))
      kontur[r].el.opacity *= tavozik ? egyAblak(epR[r]) : elFelirat(epR[r])
      // (by the alpha, not by the brightness: on the dark paper a point without light would still cover it, as a black streak)
      reszPont[r].uniforms.uKi.value = tavozik ? ki : 1
    }
    for (const t of talpok) t.m.opacity *= repulesAllapot && t.resz !== repulesAllapot.resz ? egyAblak(epR[t.resz]) : elFelirat(epR[t.resz])
  }
  /** The object is handed over (`atad`): nothing is drawn until `atadVege`. */
  let atadva: Resz | null = null
  const kor = (most: number) => {
    if (atadva) return
    if (most - elozo < KERET_MIN) return
    const dt = Math.min(64, most - elozo)
    const rawDt = most - elozo
    elozo = most
    if (szint >= 3) return
    const mozog = latszik && szint < 2 && eletHat()
    let valtozott = false
    if (fagyott !== null) {
      erk = fagyott
      for (const p of pontAnyagok) p.anyag.uniforms.erk.value = erk
    } else if (erk < 1 && latszik) {
      erk = szint >= 2 ? 1 : Math.min(1, erk + dt / ERKEZES_MS)
      for (const p of pontAnyagok) p.anyag.uniforms.erk.value = erk
      valtozott = true
    }
    for (const r of ['weboldal', 'mernoki'] as const) {
      const d = cel[r] - mostani[r]
      if (Math.abs(d) > 0.002) {
        mostani[r] += d * Math.min(1, dt / 70)
        valtozott = true
      } else if (d !== 0) {
        mostani[r] = cel[r]
        valtozott = true
      }
    }
    if (repulesAllapot) {
      const a = repulesAllapot
      if (!repulesTart) a.fok = Math.min(1, Math.max(0, a.fok + (a.irany * dt) / REPULES_MS))
      lagyFok = a.haza ? 1 - kameraLagy(1 - a.fok) : kameraLagy(a.fok)
      if (a.irany > 0 && a.fok > REPULES_LETESZ && kiemelt) {
        kiemelt = ''
        cel[a.resz] = FENY.alap
      }
      // (the balloons come back when the scene is nearly home)
      if (a.irany < 0 && lagyFok < 0.3) tarolo.classList.remove('repul')
      repulesAll()
      ballonHely()
      if (a.irany < 0 && lagyFok < 0.3) o.ballonMozdult?.()
      valtozott = true
      if (a.irany < 0 && a.fok <= 0) repulesVege()
    }
    // The plotter's pen: the plan's draw once the scene has arrived, and again when the page asks; a dip on a light; the idle homing; one motion at a time, and only where the life runs. Where the
    // life stands the drawing is finished and stays so (a later start of the life does not take the plan back off the sheet). A flight to the plotter does not cut the draw: it runs the rest of it
    // in SIET_MS, so the sheet is handed over drawn, by the pen, not by a jump (the reviews of 2026-12-17); in a flight to the laptop one under way runs on, and one not yet come waits.
    if (toll && !fagy.mernoki) {
      if (!tervKesz && (!eletHat() || szint >= 2)) {
        tollNyugszik()
        valtozott = true
      }
      const repul = repulesAllapot?.irany === 1 && repulesAllapot.resz === 'mernoki'
      const uj = !tervKesz ? erk >= 1 && (repul || !repulesAllapot) : tervKeres && !repulesAllapot
      if (uj && tollKezd < 0 && mozog) {
        // (the first play starts on the blank sheet; a play over the finished plan first takes it off)
        if (tervKesz) tervMs = 0
        tervKesz = false
        tervKeres = false
        tollFajta = 'rajz'
        tollKezd = most
        tollDb++
      }
      if (!mozog || kiemelt !== 'mernoki') tervKeres = false
      if ((kalibKeres || (!kalibVolt && most - utolsoBe > TETLEN_MS && !kiemelt)) && tervKesz && tollKezd < 0 && mozog && !repulesAllapot) {
        tollFajta = 'kalib'
        tollKezd = most
        kalibVolt = true
        tollDb++
      }
      kalibKeres = false
      if (tollKeres && tervKesz && tollKezd < 0 && mozog && !repulesAllapot) {
        tollFajta = 'kopp'
        tollKezd = most
        tollDb++
      }
      // a dip asked for while the homing runs waits for its end (a hover that cuts the homing short dips the pen once the arm is back)
      if (!(tollKezd >= 0 && tollFajta === 'kalib')) tollKeres = false
      if (tollKezd >= 0 && tollFajta === 'rajz') {
        if (repul && tervSiet === 1) tervSiet = Math.max(1, (TERV_MS - tervMs) / SIET_MS)
        tervMs += Math.min(JATEK_LEPES, rawDt) * tervSiet
        if (tervMs >= TERV_MS || !mozog) tollNyugszik()
        else {
          tollFok = tervMs / TERV_MS
          tervAll(tervMs)
          ballonHely()
        }
        valtozott = true
      } else if (tollKezd >= 0) {
        // (a dip asked for during the homing cuts it short too, so the dip comes once the arm is back, not after the whole homing)
        if (tollFajta === 'kalib' && Number.isNaN(kalibTol) && mozog && (kiemelt || repulesAllapot || tollKeres)) {
          kalibTol = kalibX
          kalibLe = tollLe
          tollKezd = most
          tollFok = 0
        }
        const hossz = tollFajta === 'kopp' ? KOPP_MS : Number.isNaN(kalibTol) ? KALIB_MS : KALIB_VISSZA_MS
        const u = Math.min((most - tollKezd) / hossz, tollFok + TOLL_LEPES)
        if (u >= 1 || !mozog || (repulesAllapot && tollFajta === 'kopp')) tollNyugszik()
        else {
          tollFok = u
          if (tollFajta === 'kopp') toll.poz(TERV.nyug, Math.sin(Math.PI * u))
          else {
            if (!Number.isNaN(kalibTol)) {
              kalibX = kalibTol + (TERV.nyug - kalibTol) * lagy(u)
              toll.poz(kalibX, kalibLe * (1 - lagy(Math.min(1, u * 3))))
            } else {
              // out to the home end (40 %), a tap there (40-58 %), back (58-100 %)
              const ut = u < 0.4 ? lagy(u / 0.4) : u < 0.58 ? 1 : 1 - lagy((u - 0.58) / 0.42)
              kalibX = TERV.nyug + (KALIB_BAL - TERV.nyug) * ut
              toll.poz(kalibX, u > 0.43 && u < 0.55 ? Math.sin((Math.PI * (u - 0.43)) / 0.12) * 0.6 : 0)
            }
          }
          ballonHely()
        }
        valtozott = true
      }
    }
    const simaCel = karMegy() ? 1 : 0
    if (sima !== simaCel) {
      sima = mozog && !fagy.mernoki ? (simaCel ? Math.min(1, sima + dt / SZEMCSE_IDO) : Math.max(0, sima - dt / SZEMCSE_IDO)) : simaCel
      valtozott = true
    }
    // the laptop's screen, by the same rules
    if (kepernyo && !fagy.weboldal) {
      if (!kepKesz && (!eletHat() || szint >= 2)) {
        kepNyugszik()
        valtozott = true
      }
      const repul = repulesAllapot?.irany === 1 && repulesAllapot.resz === 'weboldal'
      if (!kepFut && mozog && (!kepKesz ? erk >= 1 && (repul || !repulesAllapot) : kepKeres && !repulesAllapot)) {
        if (kepKesz) kepMs = 0
        kepKesz = false
        kepFut = true
        kepDb++
      }
      kepKeres = false
      if (kepFut) {
        if (repul && kepSiet === 1) kepSiet = Math.max(1, (KEP_MS - kepMs) / SIET_MS)
        kepMs += Math.min(JATEK_LEPES, rawDt) * kepSiet
        if (kepMs >= KEP_MS || !mozog) kepNyugszik()
        else kepernyo.all(kepMs)
        valtozott = true
      }
    }
    if (emelLep(dt, mozog)) {
      kabelAll(emelY.weboldal, emelY.mernoki)
      ballonHely()
      valtozott = true
    }
    // The ambient life starts and ends as a whole: when it ends (pause, reduced motion, tier 2, scrolled away) it is reset in one frame to the still form.
    if (!mozog && eletBe) {
      eletBe = false
      kilX = kilY = 0
      kameraKileng()
      eletUniform(false, most, jelHely(), szint)
      ballonHely()
      valtozott = true
    }
    if (!mozog && !piszkos && !valtozott) {
      elozoRajzolt = false
      return
    }
    // a frame gap counts only when the frame before it was drawn too, and not while something is being resized or the tab was away
    if (o.sajatMero !== false && elozoRajzolt && !lepesre && !repulesAllapot) szintBe(rawDt)
    elozoRajzolt = true
    piszkos = false
    // a damaged message stands on the cable: no signal; the next one starts at the laptop
    const all = o.megallt?.() === true
    if (megallt && !all && mozog) t = 0
    megallt = all
    if (mozog && !all && o.mozoghat() && erk >= 1) {
      const volt = t
      t = (t + dt / JEL_MS) % 2
      // the answer has come back to the laptop: the note on the cable and the laptop show it (asztal.ts)
      if (volt < 2 - CSOMAG_HELY.weboldal && (t >= 2 - CSOMAG_HELY.weboldal || t < volt)) document.dispatchEvent(new Event('uzenet-ert'))
    }
    if (kulonCsomag >= 0) {
      kulonCsomag += dt / KULON_MS
      if (kulonCsomag > 1.5 || !mozog) kulonCsomag = -1
    }
    jelPont.visible = erk >= 0.95 && !repulesAllapot && !all
    reszekAll()

    // the packet's head: the signal's place, in a flight running on to the chosen part
    let csomag = all ? -1 : jelHely()
    if (repulesAllapot) csomag = repulesCsomag + (CSOMAG_HELY[repulesAllapot.resz] - repulesCsomag) * Math.min(1, lagyFok * 1.5)
    if (mozog) {
      eletBe = true
      // the sway follows the mouse (not in a flight, not from tier 1 down); it is eased, so a jump of the pointer is a glide
      const k = 1 - Math.exp(-dt / KILENG_IDO)
      // the sway holds still while a leader line shows (the line is drawn to a balloon, which must not move under it)
      const tart = !o.mozoghat() && !!document.querySelector('[data-vezeto]')
      const celX = szint === 0 && !repulesAllapot ? ptrX : 0
      const celY = szint === 0 && !repulesAllapot ? ptrY : 0
      if (repulesAllapot) {
        kilX = repulesKil[0] * (1 - lagyFok)
        kilY = repulesKil[1] * (1 - lagyFok)
      } else if (!tart) {
        kilX += (celX - kilX) * k
        kilY += (celY - kilY) * k
      }
      if (repulesAllapot || Math.abs(kilX) + Math.abs(kilY) > 0.0005 || Math.abs(celX) + Math.abs(celY) > 0) {
        kameraKileng()
        ballonHely()
      }
      eletUniform(true, most, csomag, szint)
    }
    kabelHely(Math.max(0, csomag), jelPont.position)
    const kezd = performance.now()
    renderer.render(scene, kamera)
    idok.push(performance.now() - kezd)
    if (idok.length > 120) idok.shift()
    rajzolt++
    // a tier steps down only at rest: no flight, no highlight in motion
    if (lepesre && !repulesAllapot && !valtozott) szintLep()
  }
  jelol('')

  o.kiegeszit?.({
    scene, kamera, gyoker, renderer,
    doboz: (resz) => dobozKamera(pontForras[resz]),
    szet,
    nezet: (cx, cy, fel) => {
      nezetAlkalmaz({ cx, cy, fel })
      ballonHely()
      renderer.render(scene, kamera)
    },
    horgony,
    kepre: (p) => {
      const v = p.clone().project(kamera)
      return { x: ((v.x + 1) / 2) * tarolo.clientWidth, y: ((1 - v.y) / 2) * tarolo.clientHeight }
    },
  })

  const csop = (r: Resz) => csomopont(r === 'weboldal' ? 'laptop' : 'gep')
  /** Shows one part alone, or everything but it, or (null) all of the scene. */
  const lathato = (resz: Resz | null, csakAz: boolean) => {
    for (const r of ['weboldal', 'mernoki'] as const) {
      const lat = resz === null || (r === resz) === csakAz
      const c = csop(r)
      if (c) c.visible = lat
      for (const x of talpok) if (x.resz === r) x.vonal.visible = lat
    }
    for (const x of folyamok) x.visible = !csakAz
    for (const x of kabelResz) x.vonal.visible = x.dugo.visible = !csakAz
    if (csakAz) por.visible = jelPont.visible = false
    if (resz) for (const s of sarokJelek) s.vonal.visible = false
  }
  function atad(resz: Resz): { kep: HTMLCanvasElement; hely: Doboz } {
    const w = tarolo.clientWidth, h = tarolo.clientHeight
    const landolt = repulesAllapot?.resz === resz && repulesAllapot.irany > 0
    jelolUtan = ''
    mozgasUtan = null
    vaszon.style.cursor = ''
    tollNyugszik()
    kepNyugszik()
    sima = 0
    if (landolt) repulesHelyre(resz, 1)
    else if (repulesAllapot) visszaall(true)
    kilX = kilY = 0
    kameraAlap()
    emelNyugszik()
    kiemelt = ''
    for (const r of ['weboldal', 'mernoki'] as const) if (!landolt) mostani[r] = cel[r] = FENY.alap
    eletUniform(false, 0, jelHely(), szint)
    // the still's view, the object alone, in the still's own box
    const c = hova(resz)
    const cel0 = reszNezet(resz)
    const allapot = repulesAllapot
    repulesAllapot = { resz, fok: landolt ? 1 : 0, irany: 1 }
    repulesAll(cel0, 1)
    repulesAllapot = allapot
    reszekAll()
    lathato(resz, true)
    renderer.render(scene, kamera)
    const pr = renderer.getPixelRatio()
    const kep = document.createElement('canvas')
    kep.width = Math.round(c.w * pr)
    kep.height = Math.round(c.h * pr)
    kep.getContext('2d')?.drawImage(vaszon, c.x * pr, c.y * pr, c.w * pr, c.h * pr, 0, 0, kep.width, kep.height)
    // where that view stands in the view the visitor sees now
    const n = landolt ? cel0 : alapNezet
    const k = cel0.fel / n.fel
    const hely = { x: w / 2 + (c.x - w / 2) * k + ((cel0.cx - n.cx) * h) / (2 * n.fel), y: h / 2 + (c.y - h / 2) * k - ((cel0.cy - n.cy) * h) / (2 * n.fel), w: c.w * k, h: c.h * k }
    // the desk without it (after a flight there is nothing left on it)
    repulesAll()
    lathato(resz, false)
    talaj.visible = !landolt
    renderer.render(scene, kamera)
    atadva = resz
    return { kep, hely }
  }
  function atadVege() {
    if (!atadva) return
    atadva = null
    lathato(null, false)
    talaj.visible = true
    elozo = performance.now()
    piszkos = true
  }

  const vilag: Vilag = {
    jelol,
    erkezes: (fok) => {
      fagyott = fok
      if (fok === null) erk = Math.min(erk, 1)
      piszkos = true
    },
    keretIdo: () => (idok.length ? [...idok].sort((a, b) => a - b)[Math.floor(idok.length / 2)] : 0),
    keretek: () => rajzolt,
    kalibral: () => {
      kalibKeres = true
      piszkos = true
    },
    koppint: () => {
      tollKeres = true
      piszkos = true
    },
    jatszd: (resz) => {
      if (repulesAllapot) return
      if (resz === 'mernoki') tervKeres = tollFajta !== 'rajz' || tollKezd < 0
      else kepKeres = !kepFut
      piszkos = true
    },
    kepernyoFriss: () => {
      kepernyo?.friss()
      piszkos = true
    },
    befejez: () => {
      if (tervKesz && kepKesz && tollKezd < 0 && sima === 0) return
      sima = 0
      tollNyugszik()
      kepNyugszik()
      renderer.render(scene, kamera)
    },
    all: (resz, ms) => {
      fagy[resz] = ms !== null
      if (resz === 'mernoki') {
        if (ms === null) tollNyugszik()
        else {
          tollKezd = -1
          karFagy = ms < TERV_MS
          tervAll(ms)
          ballonHely()
        }
      } else if (ms === null) kepNyugszik()
      else {
        kepFut = false
        kepernyo?.all(ms)
      }
      piszkos = true
    },
    kep: () => ({ aktiv: kepFut, ms: kepMs, db: kepDb, kesz: kepKesz }),
    toll: () => ({ aktiv: tollKezd >= 0, fajta: tollKezd >= 0 ? tollFajta : '', fok: tollFok, le: tollLe, db: tollDb, rajzolt: tervKesz, takar: takaroLatszik }),
    get nyugvoSzel() {
      return nyugvoSzel
    },
    reszDoboz: (resz) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
      for (const q of pontForras[resz]) {
        const v = q.clone().project(kamera)
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
      }
      const w = tarolo.clientWidth, h = tarolo.clientHeight
      return { x0: ((x0 + 1) / 2) * w, x1: ((x1 + 1) / 2) * w, y0: ((1 - y1) / 2) * h, y1: ((1 - y0) / 2) * h }
    },
    tollakFrissit: (uj) => {
      reszSzin.weboldal.set(uj.aranyForro)
      reszSzin.mernoki.set(uj.cian)
      elSzin.weboldal.set(uj.arany)
      elSzin.mernoki.set(uj.cian)
      vilagos = vilagosPapir(uj.papir)
      for (const s of sarokJelek) s.m.color.copy(elSzin[s.resz])
      for (const p of pontAnyagok) {
        p.anyag.uniforms.szin.value.copy(reszSzin[p.szinje])
        p.anyag.uniforms.uVil.value = vilagos ? 1 : 0
        p.anyag.blending = vilagos ? NormalBlending : AdditiveBlending
        p.anyag.needsUpdate = true
      }
      for (const resz of ['weboldal', 'mernoki'] as const) {
        kontur[resz].el.color.copy(elSzin[resz])
        kitR[resz].color.set(uj.papir)
      }
      kitoltes.color.set(uj.papir)
      for (const t of talpok) t.m.color.copy(elSzin[t.resz])
      for (const { resz, m, dugo } of kabelResz) {
        m.color.copy(elSzin[resz])
        ;(dugo.material as MeshBasicMaterial).color.copy(elSzin[resz])
      }
      ;(rács.uniforms.szin.value as Color).set(uj.szel ?? uj.halvany)
      ;(jelPont.material as MeshBasicMaterial).color.set(uj.aranyForro)
      ;(por.material.uniforms.szin.value as Color).set(uj.halvany)
      piszkos = true
    },
    ekranFeny: (resz) => {
      const k = kepernyok.find((x) => x.name.startsWith(resz === 'weboldal' ? 'l_' : 'g_'))
      return k ? (k.material as MeshBasicMaterial).opacity : 1
    },
    kiemelt: () => (repulesAllapot && repulesAllapot.irany > 0 ? repulesAllapot.resz : kiemelt),
    repul,
    visszaall,
    haza,
    atad,
    atadVege,
    repulAll: (resz, fok) => {
      if (fok === null) visszaall(true)
      else {
        tollNyugszik()
        kepNyugszik()
        repulesHelyre(resz, fok)
        repulesTart = true
      }
    },
    repules: () => (repulesAllapot ? { resz: repulesAllapot.resz, fok: repulesAllapot.fok } : null),
    szint: () => szint,
    elet: () => ({ aktiv: eletBe, por: por.visible, kileng: Math.hypot(kilX * KILENG_X, kilY * KILENG_Y), jel: t, kulon: kulonCsomag }),
    kabelPont,
    kepPont: (x, y) => {
      const k = kepernyok.find((q) => q.name === 'l_kepernyo')!
      const [o0, u1, v1] = [sarok(k, 0, 0)!, sarok(k, 1, 0)!, sarok(k, 0, 1)!]
      return ablakban(o0.clone().addScaledVector(u1.sub(o0), x / KEP.w).addScaledVector(v1.sub(o0), y / KEP.h).applyMatrix4(k.matrixWorld))
    },
    emeles: (resz) => ({ y: emelY[resz], jel: jelK[resz] }),
    szintMeres: (ms) => {
      szintBe(ms)
      if (lepesre && !repulesAllapot) szintLep()
    },
    leall() {
      renderer.setAnimationLoop(null)
      figyelo.disconnect()
      lato.disconnect()
      gyoker.traverse((x) => {
        if (x instanceof Mesh || x instanceof Points || x instanceof LineSegments2) x.geometry.dispose()
      })
      for (const p of pontAnyagok) p.anyag.dispose()
      for (const m of vonalAnyagok) m.dispose()
      for (const { vonal, dugo } of kabelResz) {
        vonal.geometry.dispose()
        dugo.geometry.dispose()
        ;(dugo.material as Material).dispose()
      }
      kepernyo?.leall()
      kitoltes.dispose()
      for (const k of Object.values(kitR)) k.dispose()
      rács.dispose()
      removeEventListener('pointermove', ptrMozog)
      for (const n of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'] as const) removeEventListener(n, bemenet)
      porGeo.dispose()
      por.material.dispose()
      renderer.dispose()
      vaszon.remove()
      fedo.remove()
      tarolo.classList.remove('repul')
    },
  }

  // The first frame before the scene shows: the shaders are compiled (off the main thread where the browser can), the pictures go up to the GPU and one frame is drawn unseen, and only when the
  // GPU is through with it does the loop, and with it the arrival, start. Without this the first frame that was seen held the page for about 0.2 s in the middle of the arrival.
  await bemelegit(renderer, scene, kamera, [por, jelPont])
  // (also when it was lost and given back between two looks: the listener has put the tier to 3)
  if (vilag.szint() >= 3 || renderer.getContext().isContextLost()) {
    vilag.leall()
    throw new Error('the WebGL context was lost while the first frame was being made')
  }
  // the pause key or reduced motion that came during the wait: the finished form at once, no arrival
  if (!eletHat()) {
    erk = 1
    for (const p of pontAnyagok) p.anyag.uniforms.erk.value = 1
    tollNyugszik()
    kepNyugszik()
  }
  elozo = performance.now()
  utolsoBe = Math.max(utolsoBe, elozo)
  renderer.setAnimationLoop(kor)
  return vilag
}

/** Compiles, uploads and draws one frame with everything in it that shows later (`rejtett` is hidden now), and waits for the GPU. The waits together last BEMELEGIT_MS at most; a frame drawn after a compile that
 *  did not end in that time can still hold the page, as the first frame always did. */
const BEMELEGIT_MS = 3000
async function bemelegit(renderer: WebGLRenderer, scene: Scene, kamera: OrthographicCamera, rejtett: Object3D[]): Promise<void> {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const hatar = performance.now() + BEMELEGIT_MS
  const varj = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))
  await Promise.race([renderer.compileAsync(scene, kamera).catch(() => undefined), varj(BEMELEGIT_MS)])
  if (gl.isContextLost()) return
  const volt = rejtett.map((x) => x.visible)
  for (const x of rejtett) x.visible = true
  renderer.render(scene, kamera)
  rejtett.forEach((x, i) => { x.visible = volt[i] })
  const jel = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
  while (jel && performance.now() < hatar && !gl.isContextLost() && gl.getSyncParameter(jel, gl.SYNC_STATUS) !== gl.SIGNALED) await varj(8)
  gl.deleteSync(jel)
}
