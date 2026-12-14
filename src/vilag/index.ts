// The home page's 3D workbench (DESIGN.md section 4, "Keverék" on the Rajzlap sheet; owner's picks of 2026-12-14): the objects modelled in Blender
// (scripts/blender/jelenet.py -> public/vilag/asztal.glb), matte real materials, an ink outline on every object (an inverted hull plus the feature edges),
// hatching on the faces turned away from the lamp, and the part colour (gold web, cyan engineering, ink hybrid) on the outline of the chosen object only.
// One orthographic, oblique view, like the drawing it replaces. The one moving thing is the signal dot on the probe cable; it stands still under reduced
// motion and while the page's motion control is on pause.
//
// This file is built as ONE self-contained module (vite.config.ts, `vilag()`), loaded by the home page's script (src/site/asztal/asztal.ts) only on a wide
// screen with WebGL2 and a good connection. It has no top-level side effect: `inditas()` starts it. If anything fails, the SVG drawing stays.

import {
  BackSide,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  EdgesGeometry,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  OrthographicCamera,
  PCFSoftShadowMap,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  Box3,
  type Material,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'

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
  /** Light one part (the outline in its colour), or none. */
  jelol: (resz: Resz | '') => void
  /** Stop rendering and free the GPU. */
  leall: () => void
  /** Median time of the render call over the last 120 drawn frames, ms (CPU side; for tests and the PR's numbers). */
  keretIdo: () => number
  /** The part lit now ('' for none). */
  kiemelt: () => Resz | ''
  /** Frames drawn so far (frames are drawn on demand, so a still scene stops counting). */
  keretek: () => number
}

/** Which object is which part. The test board belongs to the instrument. */
const RESZEK: Record<string, Resz> = { laptop: 'weboldal', muszer: 'mernoki', panel: 'mernoki', oszlop: 'egyedi' }
/** Small parts get no outline: it would be noise at this size. */
const NINCS_KONTUR = /^l_b\d|l_space|p_pad|p_lyuk|m_jel|kepernyo|kijelzo|o_csik|m_led|p_led/

export async function inditas(o: Inditas): Promise<Vilag> {
  const { tarolo, tollak } = o
  const vaszon = document.createElement('canvas')
  vaszon.className = 'jelenet3d-vaszon'
  tarolo.append(vaszon)

  const renderer = new WebGLRenderer({ canvas: vaszon, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.35
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.45

  const kamera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 20)
  kamera.position.set(-1.25, 1.35, 2.1)

  // Light: a warm desk lamp from the left (the shadows), a cool fill from the instrument's side, a faint sky.
  const lampa = new DirectionalLight(0xffd9a0, 2.6)
  lampa.position.set(-1.6, 2.2, 1.0)
  lampa.castShadow = true
  lampa.shadow.mapSize.set(2048, 2048)
  Object.assign(lampa.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.1, far: 6 })
  lampa.shadow.bias = -0.0004
  lampa.shadow.radius = 4
  scene.add(lampa)
  const hideg = new DirectionalLight(0x9fdcff, 0.7)
  hideg.position.set(1.8, 0.8, 1.2)
  scene.add(hideg)
  scene.add(new HemisphereLight(0x6a5d48, 0x0c0a08, 1.4))

  const talaj = new Mesh(new PlaneGeometry(6, 6), new ShadowMaterial({ color: 0x000000, opacity: 0.55 }))
  talaj.rotation.x = -Math.PI / 2
  talaj.receiveShadow = true
  scene.add(talaj)

  // Hatching: diagonal pen lines on the faces turned away from the lamp, fixed to the screen like a drawn hatch.
  const lampaIrany = { value: new Vector3() }
  const sraffSzin = { value: new Color(tollak.sraff) }
  const satiroz = (m: MeshStandardMaterial) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.lampaIrany = lampaIrany
      sh.uniforms.sraffSzin = sraffSzin
      sh.fragmentShader =
        'uniform vec3 lampaIrany;\nuniform vec3 sraffSzin;\n' +
        sh.fragmentShader.replace(
          '#include <dithering_fragment>',
          `#include <dithering_fragment>
          float arnyek = 1.0 - clamp(dot(normalize(normal), lampaIrany), 0.0, 1.0);
          float vonal = step(0.78, fract((gl_FragCoord.x + gl_FragCoord.y) / 7.0));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, sraffSzin, vonal * smoothstep(0.55, 0.9, arnyek) * 0.5);`,
        )
    }
    m.needsUpdate = true
  }

  const gltf = await new GLTFLoader().loadAsync(o.modell)
  const gyoker = gltf.scene
  const anyagok = new Set<Material>()
  gyoker.traverse((x) => {
    if (!(x instanceof Mesh)) return
    x.castShadow = true
    x.receiveShadow = true
    const m = x.material as MeshStandardMaterial
    if (anyagok.has(m)) return
    anyagok.add(m)
    if (m.emissiveMap) m.emissiveIntensity = 1.0
    else {
      m.roughness = Math.max(m.roughness, 0.55)
      m.metalness = Math.min(m.metalness, 0.6)
      if (m.emissive.getHex() > 0) m.emissiveIntensity = 0.35
      satiroz(m)
    }
  })
  scene.add(gyoker)

  // The outline of each part: an inverted hull (back faces pushed out along the normal, so rounded bodies keep a clean silhouette) and the feature edges.
  const vonalAnyagok: LineMaterial[] = []
  const kontur: Record<Resz, { hull: ShaderMaterial; el: LineMaterial; szin: string; gyokerek: Object3D[] }> = {
    weboldal: { hull: hullAnyag(tollak.halvany), el: elAnyag(tollak.halvany), szin: tollak.arany, gyokerek: [] },
    mernoki: { hull: hullAnyag(tollak.halvany), el: elAnyag(tollak.halvany), szin: tollak.cian, gyokerek: [] },
    egyedi: { hull: hullAnyag(tollak.halvany), el: elAnyag(tollak.halvany), szin: tollak.tinta, gyokerek: [] },
  }
  function elAnyag(szin: string) {
    const m = new LineMaterial({ color: new Color(szin).getHex(), linewidth: 1.0, worldUnits: false })
    vonalAnyagok.push(m)
    return m
  }
  for (const [nev, resz] of Object.entries(RESZEK)) {
    const t = gyoker.getObjectByName(nev)
    if (!t) continue
    kontur[resz].gyokerek.push(t)
    const halok: Mesh[] = []
    t.traverse((x) => {
      if (x instanceof Mesh) halok.push(x)
    })
    for (const h of halok) {
      if (NINCS_KONTUR.test(h.name)) continue
      h.add(new Mesh(h.geometry, kontur[resz].hull))
      const el = new EdgesGeometry(h.geometry, 40)
      const v = new LineSegments2(new LineSegmentsGeometry().setPositions(el.attributes.position.array as Float32Array), kontur[resz].el)
      v.renderOrder = 2
      h.add(v)
      el.dispose()
    }
  }

  // The cables of the drawing: laptop to pillar, and the probe from the instrument to the test board; the signal dot runs on the probe.
  const kabelAnyag = new MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.8 })
  const kabel = (pontok: [number, number, number][]) => {
    const g = new TubeGeometry(new CatmullRomCurve3(pontok.map((p) => new Vector3(...p))), 120, 0.0034, 8)
    const m = new Mesh(g, kabelAnyag)
    m.castShadow = true
    scene.add(m)
  }
  kabel([[-0.1, 0.004, 0.02], [-0.06, 0.003, -0.1], [-0.02, 0.003, -0.25], [0.0, 0.02, -0.39]])
  const szonda: [number, number, number][] = [[0.3, 0.04, 0.08], [0.26, 0.004, 0.2], [0.2, 0.004, 0.3], [0.16, 0.008, 0.3]]
  kabel(szonda)
  const jelUt = new CatmullRomCurve3(szonda.map(([x, y, z]) => new Vector3(x, y + 0.004, z)))
  const jelPont = new Mesh(new SphereGeometry(0.0065, 16, 12), new MeshBasicMaterial({ color: new Color(tollak.aranyForro) }))
  scene.add(jelPont)

  // Fit the orthographic view to the objects, in the box of the drawing it replaces.
  gyoker.updateMatrixWorld(true)
  kamera.lookAt(new Box3().setFromObject(gyoker).getCenter(new Vector3()))
  kamera.updateMatrixWorld()
  function meret() {
    const w = Math.max(1, tarolo.clientWidth)
    const h = Math.max(1, tarolo.clientHeight)
    renderer.setSize(w, h, false)
    // The objects' extent in the camera's own axes, from their vertices (an axis-aligned box's corners would leave a wide empty margin).
    const inv = kamera.matrixWorldInverse
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    const v = new Vector3()
    gyoker.traverse((x) => {
      if (!(x instanceof Mesh) || x.material instanceof ShaderMaterial) return
      const poz = x.geometry.attributes.position
      const lepes = Math.max(1, Math.floor(poz.count / 400))
      for (let i = 0; i < poz.count; i += lepes) {
        v.fromBufferAttribute(poz, i).applyMatrix4(x.matrixWorld).applyMatrix4(inv)
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
      }
    })
    const szel = x1 - x0
    const mag = y1 - y0
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    const fel = Math.max(mag / 2, szel / 2 / (w / h)) * 1.12
    kamera.left = cx - (fel * w) / h
    kamera.right = cx + (fel * w) / h
    kamera.top = cy + fel
    kamera.bottom = cy - fel
    kamera.updateProjectionMatrix()
    for (const m of vonalAnyagok) m.resolution.set(w * renderer.getPixelRatio(), h * renderer.getPixelRatio())
  }
  // The balloons of the drawing (numbers as in the parts list), drawn over the canvas and tied to a point on each object; the page's CSS styles them (.r-ballon, muhely.css).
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
    const b = new Box3()
    for (const t of kontur[resz].gyokerek.slice(0, 1)) b.setFromObject(t)
    const m = b.getSize(new Vector3())
    const pont =
      resz === 'weboldal' ? new Vector3(b.min.x + m.x * 0.3, b.max.y, b.min.z + m.z * 0.3)
      : resz === 'mernoki' ? new Vector3(b.max.x - m.x * 0.15, b.max.y, b.min.z + m.z * 0.5)
      : new Vector3(b.min.x + m.x * 0.5, b.min.y + m.y * 0.8, b.min.z + m.z * 0.5)
    const eltol: [number, number] = resz === 'weboldal' ? [-40, -80] : resz === 'mernoki' ? [40, -80] : [80, -50]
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
  // Frames are drawn on demand: after a resize or a highlight, and every frame only while the signal dot moves and the scene is on screen.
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

  let kiemelt: Resz | '' = ''
  function jelol(resz: Resz | '') {
    kiemelt = resz
    for (const [n, k] of Object.entries(kontur) as [Resz, (typeof kontur)[Resz]][]) {
      const be = n === resz
      const szin = new Color(be ? k.szin : tollak.halvany)
      k.hull.uniforms.szin.value.copy(szin)
      k.hull.uniforms.vastag.value = be ? 0.0032 : 0.0022
      k.el.color.copy(szin)
      k.el.linewidth = be ? 1.5 : 1.0
    }
    vaszon.style.cursor = resz ? 'pointer' : ''
    piszkos = true
  }

  // The pointer: hovering an object lights it, a click opens its part.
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

  const idok: number[] = []
  let elozo = performance.now()
  let t = 0.45
  let rajzolt = 0
  renderer.setAnimationLoop((most: number) => {
    const dt = Math.min(64, most - elozo)
    elozo = most
    const mozog = latszik && o.mozoghat()
    if (!mozog && !piszkos) return
    piszkos = false
    if (mozog) t = (t + dt / 2600) % 1
    jelPont.position.copy(jelUt.getPointAt(t))
    lampaIrany.value.copy(lampa.position).normalize().transformDirection(kamera.matrixWorldInverse)
    const kezd = performance.now()
    renderer.render(scene, kamera)
    idok.push(performance.now() - kezd)
    if (idok.length > 120) idok.shift()
    rajzolt++
  })
  jelol('')

  return {
    jelol,
    keretIdo: () => (idok.length ? [...idok].sort((a, b) => a - b)[Math.floor(idok.length / 2)] : 0),
    keretek: () => rajzolt,
    kiemelt: () => kiemelt,
    leall() {
      renderer.setAnimationLoop(null)
      figyelo.disconnect()
      lato.disconnect()
      renderer.dispose()
      pmrem.dispose()
      vaszon.remove()
      fedo.remove()
    },
  }
}

function hullAnyag(szin: string) {
  return new ShaderMaterial({
    side: BackSide,
    uniforms: { szin: { value: new Color(szin) }, vastag: { value: 0.0022 } },
    vertexShader: 'uniform float vastag; void main(){ vec3 p = position + normal * vastag; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform vec3 szin; void main(){ gl_FragColor = vec4(szin, 1.0); }',
  })
}
