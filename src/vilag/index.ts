// The home page's 3D workbench (DESIGN.md section 4; owner's pick of 2026-12-14 21:12: "professional models with light particles", the old world's light language).
// Three real models (a laptop, a handheld oscilloscope, a charging pillar; Sketchfab, CC BY, credit in the imprint) and our own test board, prepared by
// scripts/modellek/epit.mjs into public/vilag/asztal.glb, are drawn as LIGHT: the bodies are filled with the page's own paper colour (they only hide what is behind
// them), and the form is made of particles sitting on the surfaces, a thin edge line, and a stream of particles along the signal cable. The screens (the laptop's
// bakery page, the instrument's trace, the pillar's charge state) are real pictures with no particles on them. No blurred light pool, no glow on text or UI.
// One orthographic oblique view, like the drawing it replaces. The one moving thing at rest is the signal on the cable; it stands still under reduced motion and
// while the page's motion control is on pause.
//
// This file is built as ONE self-contained module (vite.config.ts, `vilag()`), loaded by the home page's script (src/site/asztal/asztal.ts) only on a wide
// screen with WebGL2 and a good connection. It has no top-level side effect: `inditas()` starts it. If anything fails, the SVG drawing stays.

import {
  AdditiveBlending,
  Box3,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  EdgesGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'

export type Resz = 'weboldal' | 'mernoki' | 'egyedi'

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
  tollak: Tollak
  /** Is the signal allowed to move now (no reduced motion, no pause)? Asked every frame. */
  mozoghat: () => boolean
  /** The balloon number of each part, as in the parts list. */
  ballonok: Record<Resz, number>
  /** A click on an object: the page opens that part. */
  valaszt: (resz: Resz) => void
}

export interface Vilag {
  /** Light one part (it gets brighter, the others fade), or none. */
  jelol: (resz: Resz | '') => void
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
}

/** Which model group is which part. The test board belongs to the instrument. */
const RESZEK: Record<string, Resz> = { laptop: 'weboldal', muszer: 'mernoki', panel: 'mernoki', oszlop: 'egyedi' }
/** The parts that are screens (a real picture, no particles) and the light bar and LEDs (no outline). */
const KEPERNYO = /^(l_kepernyo|m_kepernyo|o_kijelzo)$/
const NINCS_KONTUR = /^(l_kepernyo|m_kepernyo|o_kijelzo|o_csik|p_pad|p_lyuk|p_led|m_lab)/
/** Particles per square metre of surface, the cap per mesh, and the fixed seed (the picture is the same on every load and in every test). */
const SURUSEG = 380000
const MAX_PONT = 30000
const MAG = 20261215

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
  const reszSzin: Record<Resz, Color> = {
    weboldal: new Color(tollak.aranyForro),
    mernoki: new Color(tollak.cian),
    egyedi: new Color(tollak.tinta),
  }
  const elSzin: Record<Resz, Color> = { weboldal: new Color(tollak.arany), mernoki: new Color(tollak.cian), egyedi: new Color(tollak.tinta) }

  // ---- the model
  const gltf = await new GLTFLoader().loadAsync(o.modell)
  const gyoker = gltf.scene
  scene.add(gyoker)
  gyoker.updateMatrixWorld(true)
  const csomopont = (nev: string) => gyoker.getObjectByName(nev) as Object3D | undefined
  const horgony = (nev: string) => (csomopont(nev) ? csomopont(nev)!.getWorldPosition(new Vector3()) : new Vector3())

  // The fill: the page's own paper colour, pushed back a little so the outline sits on the surface without z-fighting.
  // (It fades in during the arrival, so that no black silhouette shows while the particles are still on their way.)
  const kitoltes = new MeshBasicMaterial({ color: new Color(tollak.papir), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: true, opacity: 0 })
  const reszAlatt = (x: Object3D): Resz | '' => {
    for (let y: Object3D | null = x; y; y = y.parent) if (RESZEK[y.name]) return RESZEK[y.name]
    return ''
  }

  // ---- the ground: a faint drawing-sheet grid, drawn in the shader with a line width of one pixel whatever the zoom, fading out towards the canvas edge
  // (the fade is in the shader, not a CSS mask, so no hard canvas edge shows).
  const rács = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { szin: { value: new Color(tollak.szel ?? tollak.halvany) }, felbontas: { value: new Vector2(1, 1) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
    fragmentShader: `uniform vec3 szin; uniform vec2 felbontas; varying vec3 vP;
      float vonal(float c, float lepes) { float x = c / lepes; float g = abs(fract(x - 0.5) - 0.5) / max(fwidth(x), 1e-5); return 1.0 - min(g, 1.0); }
      void main(){
        float kis = max(vonal(vP.x, 0.05), vonal(vP.z, 0.05)) * 0.45;
        float nagy = max(vonal(vP.x, 0.25), vonal(vP.z, 0.25));
        vec2 uv = gl_FragCoord.xy / felbontas;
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
  }
  const pontAnyagok: Pontok[] = []
  const pontAnyag = (szin: Color, fenyero: number, resz: Pontok['resz']) => {
    const anyag = new ShaderMaterial({
      uniforms: { szin: { value: szin.clone() }, fenyero: { value: fenyero }, pr: { value: renderer.getPixelRatio() }, erk: { value: 1 } },
      vertexShader: `attribute float meret; attribute vec3 kezdo; attribute float kesl; uniform float pr; uniform float erk; varying float vA;
        void main(){
          float e = clamp((erk - kesl) / 0.45, 0.0, 1.0); e = 1.0 - pow(1.0 - e, 3.0);
          vA = 0.12 + 0.88 * e;
          vec4 mv = modelViewMatrix * vec4(mix(kezdo, position, e), 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = meret * pr * (1.0 + (1.0 - e) * 0.6);
        }`,
      fragmentShader: `uniform vec3 szin; uniform float fenyero; varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.0, d); a = a * a * vA;
          gl_FragColor = vec4(szin * fenyero * a, a);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    pontAnyagok.push({ anyag, resz, alap: fenyero })
    return anyag
  }
  const reszPont: Record<Resz, ShaderMaterial> = {
    weboldal: pontAnyag(reszSzin.weboldal, 0.9, 'weboldal'),
    mernoki: pontAnyag(reszSzin.mernoki, 0.9, 'mernoki'),
    egyedi: pontAnyag(reszSzin.egyedi, 0.9, 'egyedi'),
  }

  // The cable, as the path the particles run out of at arrival and the signal runs on afterwards: laptop -> instrument (it passes through the housing) -> pillar.
  const kabelPontok = [
    horgony('a_kabel_laptop'),
    horgony('a_kabel_muszer_be'),
    horgony('a_kabel_muszer_ki'),
    horgony('a_kabel_oszlop'),
  ]
  const kabelEmel = (p: Vector3, y: number) => new Vector3(p.x, y, p.z)
  const utPontok = [
    kabelEmel(kabelPontok[0], 0.006),
    kabelPontok[0].clone().lerp(kabelPontok[1], 0.5).setY(0.004),
    kabelEmel(kabelPontok[1], 0.006),
    kabelEmel(kabelPontok[2], 0.006),
    kabelPontok[2].clone().lerp(kabelPontok[3], 0.5).setY(0.004),
    kabelEmel(kabelPontok[3], 0.006),
  ]
  const jelUt = new CatmullRomCurve3(utPontok, false, 'centripetal')

  const testek: Mesh[] = []
  const kepernyok: Mesh[] = []
  gyoker.traverse((x) => {
    if (!(x instanceof Mesh)) return
    if (KEPERNYO.test(x.name)) kepernyok.push(x)
    else if (!/^(o_csik|p_led|m_led)/.test(x.name) || x.name === 'o_csik') testek.push(x)
  })

  const kontur: Record<Resz, { el: LineMaterial; gyokerek: Object3D[] }> = {
    weboldal: { el: new LineMaterial({ color: elSzin.weboldal, linewidth: 1.0, transparent: true, opacity: 0.8 }), gyokerek: [] },
    mernoki: { el: new LineMaterial({ color: elSzin.mernoki, linewidth: 1.0, transparent: true, opacity: 0.8 }), gyokerek: [] },
    egyedi: { el: new LineMaterial({ color: elSzin.egyedi, linewidth: 1.0, transparent: true, opacity: 0.8 }), gyokerek: [] },
  }
  const vonalAnyagok = Object.values(kontur).map((k) => k.el)
  for (const [nev, resz] of Object.entries(RESZEK)) {
    const t = csomopont(nev)
    if (t) kontur[resz].gyokerek.push(t)
  }

  for (const h of testek) {
    const resz = reszAlatt(h)
    if (!resz) continue
    const eredeti = h.material as Material
    h.material = kitoltes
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
    const suruseg = h.name === 'p_lap' ? 0.3 : /^p_(chip|pad|lyuk)/.test(h.name) ? 3 : 1
    const db = Math.min(MAX_PONT, Math.max(60, Math.round(ter * SURUSEG * suruseg)))
    const mintavetel = new MeshSurfaceSampler(new Mesh(g))
    // setRandomGenerator is in the library but not in its typings: the seeded generator keeps the picture the same on every load
    ;(mintavetel as unknown as { setRandomGenerator: (f: () => number) => void }).setRandomGenerator(rnd)
    mintavetel.build()
    const p = new Float32Array(db * 3), kz = new Float32Array(db * 3), mr = new Float32Array(db), ks = new Float32Array(db)
    const v = new Vector3(), n = new Vector3(), kv = new Vector3()
    for (let i = 0; i < db; i++) {
      mintavetel.sample(v, n)
      v.addScaledVector(n, (0.0004 + rnd() * 0.0012) / vilagMeret)
      p.set([v.x, v.y, v.z], i * 3)
      // the start of the arrival: a point on the cable, in this mesh's own space
      jelUt.getPointAt(rnd(), kv)
      kv.x += (rnd() - 0.5) * 0.05
      kv.z += (rnd() - 0.5) * 0.05
      kv.y += rnd() * 0.03
      h.worldToLocal(kv)
      kz.set([kv.x, kv.y, kv.z], i * 3)
      ks[i] = rnd() * 0.55
      mr[i] = rnd() < 0.06 ? 3.2 + rnd() * 2 : 1.1 + rnd() * 1.3
    }
    const pg = new BufferGeometry()
    pg.setAttribute('position', new Float32BufferAttribute(p, 3))
    pg.setAttribute('kezdo', new Float32BufferAttribute(kz, 3))
    pg.setAttribute('kesl', new Float32BufferAttribute(ks, 1))
    pg.setAttribute('meret', new Float32BufferAttribute(mr, 1))
    const pts = new Points(pg, h.name === 'o_csik' ? reszPont.weboldal : reszPont[resz])
    pts.renderOrder = 3
    pts.raycast = () => undefined
    h.add(pts)
    if (g !== h.geometry) g.dispose()
    if (NINCS_KONTUR.test(h.name)) continue
    const el = new EdgesGeometry(h.geometry, 38)
    const vonal = new LineSegments2(new LineSegmentsGeometry().setPositions(el.attributes.position.array as Float32Array), kontur[resz].el)
    vonal.renderOrder = 2
    vonal.raycast = () => undefined
    h.add(vonal)
    el.dispose()
  }
  for (const k of kepernyok) {
    const m = k.material as MeshBasicMaterial & { map?: { colorSpace: string } | null }
    const anyag = new MeshBasicMaterial({ map: (k.material as MeshBasicMaterial).map ?? null, toneMapped: false })
    if (anyag.map) anyag.map.colorSpace = SRGBColorSpace
    void m
    ;(k.material as Material).dispose()
    k.material = anyag
    k.renderOrder = 1
  }

  // The signal on the cable: a stream of particles (the old world's signal wave), brightest at the head, and the dot that runs on it.
  const folyam = (g0: number, g1: number, szin: Color) => {
    const hossz = jelUt.getLength() * (g1 - g0)
    const db = Math.round(hossz * 4200)
    const p = new Float32Array(db * 3), mr = new Float32Array(db), kz = new Float32Array(db * 3), ks = new Float32Array(db)
    const q = new Vector3()
    for (let i = 0; i < db; i++) {
      const t = g0 + (i / db) * (g1 - g0)
      jelUt.getPointAt(t, q)
      p.set([q.x + (rnd() - 0.5) * 0.006, q.y + rnd() * 0.005, q.z + (rnd() - 0.5) * 0.006], i * 3)
      kz.set([q.x, q.y, q.z], i * 3)
      mr[i] = 1.4 + rnd() * 2.4 * (0.3 + 0.7 * Math.sin(t * 9.0) ** 2)
    }
    const pg = new BufferGeometry()
    pg.setAttribute('position', new Float32BufferAttribute(p, 3))
    pg.setAttribute('kezdo', new Float32BufferAttribute(kz, 3))
    pg.setAttribute('kesl', new Float32BufferAttribute(ks, 1))
    pg.setAttribute('meret', new Float32BufferAttribute(mr, 1))
    const pts = new Points(pg, pontAnyag(szin, 0.9, 'kabel'))
    pts.renderOrder = 3
    pts.raycast = () => undefined
    scene.add(pts)
  }
  folyam(0, 0.5, reszSzin.weboldal)
  folyam(0.5, 1, reszSzin.mernoki)
  const jelPont = new Mesh(new SphereGeometry(0.0075, 16, 12), new MeshBasicMaterial({ color: new Color(tollak.aranyForro) }))
  jelPont.renderOrder = 4
  jelPont.visible = false
  scene.add(jelPont)

  // ---- the view: fit the orthographic camera to the objects in both axes, in the box of the drawing it replaces
  kamera.lookAt(new Box3().setFromObject(gyoker).getCenter(new Vector3()))
  kamera.updateMatrixWorld()
  const pontForras: Vector3[] = []
  gyoker.traverse((x) => {
    if (!(x instanceof Mesh) || x.material === rács) return
    const poz = x.geometry.attributes.position
    if (!poz || !testek.includes(x)) return
    const lepes = Math.max(1, Math.floor(poz.count / 500))
    for (let i = 0; i < poz.count; i += lepes) pontForras.push(new Vector3().fromBufferAttribute(poz, i).applyMatrix4(x.matrixWorld))
  })
  function meret() {
    const w = Math.max(1, tarolo.clientWidth)
    const h = Math.max(1, tarolo.clientHeight)
    renderer.setSize(w, h, false)
    rács.uniforms.felbontas.value.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio())
    const inv = kamera.matrixWorldInverse
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    const v = new Vector3()
    for (const q of pontForras) {
      v.copy(q).applyMatrix4(inv)
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
    }
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    const fel = Math.max((y1 - y0) / 2, (x1 - x0) / 2 / (w / h)) * 1.14
    kamera.left = cx - (fel * w) / h
    kamera.right = cx + (fel * w) / h
    kamera.top = cy + fel
    kamera.bottom = cy - fel
    kamera.updateProjectionMatrix()
    for (const m of vonalAnyagok) m.resolution.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio())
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
    return { g, pont, eltol }
  })
  function ballonHely() {
    const w = tarolo.clientWidth
    const h = tarolo.clientHeight
    fedo.setAttribute('viewBox', `0 0 ${w} ${h}`)
    for (const { g, pont, eltol } of ballonok) {
      const v = pont.clone().project(kamera)
      const ax = ((v.x + 1) / 2) * w
      const ay = ((1 - v.y) / 2) * h
      const bx = ax + eltol[0]
      const by = ay + eltol[1]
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

  // Frames are drawn on demand: after a resize or a highlight, and every frame only while something moves (the arrival, a highlight, the signal) and the scene is on screen.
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
  const cel: Record<Resz, number> = { weboldal: FENY.alap, mernoki: FENY.alap, egyedi: FENY.alap }
  const mostani: Record<Resz, number> = { weboldal: FENY.alap, mernoki: FENY.alap, egyedi: FENY.alap }
  let kiemelt: Resz | '' = ''
  function alkalmaz() {
    for (const r of ['weboldal', 'mernoki', 'egyedi'] as const) {
      reszPont[r].uniforms.fenyero.value = mostani[r]
      const k = kontur[r].el
      const arany = mostani[r] / FENY.alap
      k.opacity = Math.min(1, 0.8 * arany)
      k.linewidth = r === kiemelt ? 1.4 : 1.0
    }
  }
  function jelol(resz: Resz | '') {
    kiemelt = resz
    for (const r of ['weboldal', 'mernoki', 'egyedi'] as const) cel[r] = !resz ? FENY.alap : r === resz ? FENY.ki : FENY.be
    vaszon.style.cursor = resz ? 'pointer' : ''
    piszkos = true
  }

  // ---- the pointer: hovering an object lights it, a click opens its part
  const sugar = new Raycaster()
  const talalat = (e: PointerEvent): Resz | '' => {
    const r = vaszon.getBoundingClientRect()
    sugar.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), kamera)
    let legjobb: { t: number; resz: Resz } | null = null
    for (const [resz, k] of Object.entries(kontur) as [Resz, (typeof kontur)[Resz]][]) {
      for (const g of k.gyokerek) {
        const h = sugar.intersectObject(g, true)[0]
        if (h && (!legjobb || h.distance < legjobb.t)) legjobb = { t: h.distance, resz }
      }
    }
    return legjobb?.resz ?? ''
  }
  const mozgas = (e: PointerEvent) => {
    const r = talalat(e)
    if (r !== kiemelt) jelol(r)
  }
  const kattintas = (e: PointerEvent) => {
    const r = talalat(e)
    if (r) o.valaszt(r)
  }
  vaszon.addEventListener('pointermove', mozgas)
  vaszon.addEventListener('pointerleave', () => jelol(''))
  vaszon.addEventListener('click', kattintas as EventListener)

  // ---- the loop
  const idok: number[] = []
  let elozo = performance.now()
  let t = 0.08
  let rajzolt = 0
  const mozgasKezd = o.mozoghat()
  // The arrival runs only where motion is allowed (reduced motion and the pause key start in the finished state).
  let erk = mozgasKezd ? 0 : 1
  let fagyott: number | null = null
  for (const p of pontAnyagok) p.anyag.uniforms.erk.value = erk
  const elFelirat = (e: number) => Math.max(0, (e - 0.55) / 0.45)
  kitoltes.opacity = erk >= 1 ? 1 : 0
  alkalmaz()
  renderer.setAnimationLoop((most: number) => {
    const dt = Math.min(64, most - elozo)
    elozo = most
    const mozog = latszik && o.mozoghat()
    let valtozott = false
    if (fagyott !== null) {
      erk = fagyott
      for (const p of pontAnyagok) p.anyag.uniforms.erk.value = erk
    } else if (erk < 1 && latszik) {
      erk = Math.min(1, erk + dt / ERKEZES_MS)
      for (const p of pontAnyagok) p.anyag.uniforms.erk.value = erk
      valtozott = true
    }
    for (const r of ['weboldal', 'mernoki', 'egyedi'] as const) {
      const d = cel[r] - mostani[r]
      if (Math.abs(d) > 0.002) {
        mostani[r] += d * Math.min(1, dt / 70)
        valtozott = true
      } else if (d !== 0) {
        mostani[r] = cel[r]
        valtozott = true
      }
    }
    if (!mozog && !piszkos && !valtozott) return
    piszkos = false
    if (mozog && erk >= 1) t = (t + dt / 3600) % 1
    jelPont.visible = erk >= 0.95
    jelPont.position.copy(jelUt.getPointAt(t))
    alkalmaz()
    kitoltes.opacity = Math.min(1, Math.max(0, (erk - 0.3) / 0.45))
    for (const k of Object.values(kontur)) k.el.opacity *= elFelirat(erk)
    const kezd = performance.now()
    renderer.render(scene, kamera)
    idok.push(performance.now() - kezd)
    if (idok.length > 120) idok.shift()
    rajzolt++
  })
  jelol('')

  return {
    jelol,
    erkezes: (fok) => {
      fagyott = fok
      if (fok === null) erk = Math.min(erk, 1)
      piszkos = true
    },
    keretIdo: () => (idok.length ? [...idok].sort((a, b) => a - b)[Math.floor(idok.length / 2)] : 0),
    keretek: () => rajzolt,
    kiemelt: () => kiemelt,
    leall() {
      renderer.setAnimationLoop(null)
      figyelo.disconnect()
      lato.disconnect()
      gyoker.traverse((x) => {
        if (x instanceof Mesh || x instanceof Points || x instanceof LineSegments2) x.geometry.dispose()
      })
      for (const p of pontAnyagok) p.anyag.dispose()
      for (const m of vonalAnyagok) m.dispose()
      kitoltes.dispose()
      rács.dispose()
      renderer.dispose()
      vaszon.remove()
      fedo.remove()
    },
  }
}
