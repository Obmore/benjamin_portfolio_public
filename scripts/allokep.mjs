// The part pages' close-ups (public/allo/*.webp): one baked still of the 3D scene per part, in the part's colour, with the exploded view (a layer of the object drawn out along its
// axis). The pictures are committed; nothing renders them at build time (DESIGN.md section 4a, owner decision 2026-12-14: "baked still with an exploded view, no live 3D on the part
// pages"; the look is the particle scene's, not a Cycles render). Since 2026-12-16 the picture carries only the object: the dash-dot centre line and the two numbered balloons are NOT
// baked in; this script measures them on the same view and writes them to src/site/asztal/allo-adat.ts, and the page draws them over the picture as inline SVG (ReszHos in Reszek.tsx),
// so that they can be drawn in one after the other once the still has formed (mozdulat-resz.css, 06) and stay crisp at any pixel ratio.
//
//   npm run build && npx vite preview --port 4173 &      then      CHROMIUM=<browser binary> node scripts/allokep.mjs [--alap URL] [--ki public/allo]
//
// It opens /weboldal/ (for the page's tokens and balloon styles), starts the same scene module the home page loads (dist/vilag/vilag-*.js) in a transparent box with only the
// chosen part drawn, pulls the layers apart through the module's `kiegeszit` hook, measures the centre line and the balloons on that view, shoots the box at 2x with a transparent
// background and re-encodes it as WebP (1x and 2x) in the browser itself, so the script needs nothing beyond Playwright. A software GPU draws the picture (that is fine: it is a
// picture, the light is the same); look at the files before committing them.
// Both themes (DESIGN.md section 3: the light "Cianotípia" and the dark "D3" set): the same view is shot twice, once with the light tokens (`<part>-{1x,2x}.webp`) and once with the dark
// set (`<part>-sotet-{1x,2x}.webp`, the page's `data-tema="sotet"`), because the bodies are filled with the paper and the particles blend by it. The overlay is measured on the light run
// and must come out the same on the dark one (the geometry does not depend on the colours): the script stops if it does not.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (nev, alap) => {
  const i = process.argv.indexOf(nev)
  return i > 0 ? process.argv[i + 1] : alap
}
const alap = arg('--alap', 'http://127.0.0.1:4173')
const ki = path.resolve(root, arg('--ki', 'public/allo'))
const vilagFajl = fs.readdirSync(path.join(root, 'dist', 'vilag')).find((f) => /^vilag-[\w-]+\.js$/.test(f))
if (!vilagFajl) throw new Error('no dist/vilag/vilag-*.js: run npm run build first')

/** Width x height of the box in CSS pixels: the part page's close-up is 440 px wide (resz.css, .rh-rajz); the still is drawn at 2x and the 1x copy is made from it. */
const W = 480
const H = 440

fs.mkdirSync(ki, { recursive: true })
const bongeszo = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const fedesek = {}
const TEMAK = { vilagos: '', sotet: '-sotet' }
for (const [tema, utotag] of Object.entries(TEMAK)) for (const resz of ['weboldal', 'mernoki']) {
  const lap = await bongeszo.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  await lap.goto(`${alap}/${resz}/`)
  await lap.evaluate(() => document.fonts.ready)
  const png = await lap.evaluate(
    async ({ W, H, resz, url, tema }) => {
      // the theme's tokens: the dark set is the :root[data-tema="sotet"] rule of jel-tokens.css
      document.documentElement.setAttribute('data-tema', tema)
      document.body.innerHTML = ''
      document.documentElement.style.background = 'transparent'
      document.body.style.cssText = 'margin:0;background:transparent'
      const tarolo = document.createElement('div')
      tarolo.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;background:transparent`
      tarolo.innerHTML = '<style>.s-vaszon{position:absolute;inset:0;width:100%;height:100%}</style>'
      document.body.append(tarolo)
      const st = getComputedStyle(document.documentElement)
      const toll = (n) => st.getPropertyValue(n).trim()
      const modul = await import(/* @vite-ignore */ url)
      await modul.inditas({
        tarolo,
        modell: '/vilag/asztal.glb',
        tollak: { papir: toll('--papir'), tinta: toll('--tinta'), halvany: toll('--rajz-cimke'), sraff: toll('--rajz-sraff'), arany: toll('--jel'), aranyForro: toll('--jel-forro'), cian: toll('--cian') },
        ballonok: { weboldal: 1, mernoki: 2 },
        mozoghat: () => false,
        valaszt: () => undefined,
        sajatMero: false,
        kiegeszit: (k) => {
          const { scene, kamera, gyoker, renderer } = k
          const V3 = gyoker.position.constructor
          gyoker.traverse((x) => {
            if (x.isPoints) x.material.uniforms.erk.value = 1
          })
          // only the chosen part (and the ground grid) is drawn: hide the other groups, the cable streams and the dot
          const GRUPPOK = { weboldal: ['laptop'], mernoki: ['gep'] }
          for (const n of ['laptop', 'gep']) gyoker.getObjectByName(n).visible = GRUPPOK[resz].includes(n)
          for (const c of scene.children) if (c !== gyoker && c.isPoints) c.visible = false
          for (const c of scene.children) if (c.isMesh && c.geometry.type === 'SphereGeometry') c.visible = false
          // the ground drawing (footprint and hatched shadow, drawn at renderOrder -0.5 straight into the scene) belongs to the machine only: none on the laptop's still
          if (resz === 'weboldal') for (const c of scene.children) if (c.isLineSegments2 && c.renderOrder === -0.5) c.visible = false
          gyoker.updateMatrixWorld(true)
          const csomo = (n) => gyoker.getObjectByName(n)
          /** The unit normal of a quad's first triangle in world space, turned towards the camera. */
          const normal = (m) => {
            const p = m.geometry.attributes.position
            const a = new V3().fromBufferAttribute(p, 0).applyMatrix4(m.matrixWorld)
            const b = new V3().fromBufferAttribute(p, 1).applyMatrix4(m.matrixWorld)
            const c = new V3().fromBufferAttribute(p, 2).applyMatrix4(m.matrixWorld)
            const n = b.sub(a).cross(c.sub(a)).normalize()
            const nezet = new V3(0, 0, -1).transformDirection(kamera.matrixWorld)
            return n.dot(nezet) > 0 ? n.negate() : n
          }
          const kozep = (m) => {
            const p = m.geometry.attributes.position
            const s = new V3()
            for (let i = 0; i < p.count; i++) s.add(new V3().fromBufferAttribute(p, i))
            return s.divideScalar(p.count).applyMatrix4(m.matrixWorld)
          }
          /** The convex hull of points on the picture (monotone chain): the outline a drawn-out layer covers. */
          const burok = (pk) => {
            const p = [...pk].sort((a, b) => a.x - b.x || a.y - b.y)
            const kereszt = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
            const also = []
            for (const q of p) {
              while (also.length > 1 && kereszt(also[also.length - 2], also[also.length - 1], q) <= 0) also.pop()
              also.push(q)
            }
            const felso = []
            for (const q of p.reverse()) {
              while (felso.length > 1 && kereszt(felso[felso.length - 2], felso[felso.length - 1], q) <= 0) felso.pop()
              felso.push(q)
            }
            return also.slice(0, -1).concat(felso.slice(0, -1))
          }
          /** The mesh's points in world space (every vertex): its box on the picture is where a balloon's leader line ends. */
          const csucsok = (m) => {
            const p = m.geometry.attributes.position
            const ki = []
            for (let i = 0; i < p.count; i++) ki.push(new V3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld))
            return ki
          }
          const mozgat = (m, v) => {
            m.position.add(m.parent.worldToLocal(m.getWorldPosition(new V3()).add(v)).sub(m.position))
            gyoker.updateMatrixWorld(true)
          }
          // the layers drawn out, and the centre line's two ends and the balloons' points (world positions), each with the points of the part it marks
          const jel = []
          let tengely = null
          if (resz === 'weboldal') {
            const kep = csomo('l_kepernyo')
            const n = normal(kep)
            const elotte = kozep(kep)
            const helye = csucsok(kep)
            mozgat(kep, n.clone().multiplyScalar(0.2))
            tengely = [elotte.clone().addScaledVector(n, -0.3), kozep(kep)]
            jel.push([kozep(kep), csucsok(kep)], [elotte.clone(), helye])
          } else if (resz === 'mernoki') {
            // the plotter's sheet is lifted off the desk and turned up towards the viewer about its front edge, so that the plan reads (the concept's frame "the sheet lifted",
            // owner pick of 2026-12-17); the centre line is the pen's axis (see below)
            const kep = csomo('g_lap')
            const p = kep.geometry.attributes.position
            const uv = kep.geometry.attributes.uv
            const sarok = (u, v) => {
              for (let i = 0; i < p.count; i++) if (Math.abs(uv.getX(i) - u) < 1e-3 && Math.abs(uv.getY(i) - v) < 1e-3) return new V3().fromBufferAttribute(p, i).applyMatrix4(kep.matrixWorld)
              return null
            }
            const bal = sarok(0, 1), jobb = sarok(1, 1), hatul = sarok(0, 0)
            const tengelyU = jobb.clone().sub(bal).normalize()
            const elol = bal.clone().add(jobb).multiplyScalar(0.5)
            const M4 = kamera.matrixWorld.constructor
            const forgat = (szog) => {
              const T = new M4().makeTranslation(elol.x, elol.y, elol.z)
              const R = new M4().makeRotationAxis(tengelyU, szog)
              const Ti = new M4().makeTranslation(-elol.x, -elol.y, -elol.z)
              return T.multiply(R).multiply(Ti)
            }
            // the turn that lifts the back edge (its sign depends on the quad's winding)
            const SZOG = (55 * Math.PI) / 180
            const proba = hatul.clone().applyMatrix4(forgat(SZOG))
            const F = forgat(proba.y > hatul.y ? SZOG : -SZOG)
            // then a little up off the desk and towards the viewer (on the ground, the view's direction turned back), so that the pen's top still shows over the sheet's top edge
            const elore = new V3(0, 0, 1).transformDirection(kamera.matrixWorld).setY(0).normalize()
            const eltol = new V3(0, 0.03, 0).addScaledVector(elore, 0.13)
            F.premultiply(new M4().makeTranslation(eltol.x, eltol.y, eltol.z))
            const uj = F.multiply(kep.matrixWorld.clone())
            uj.premultiply(kep.parent.matrixWorld.clone().invert()).decompose(kep.position, kep.quaternion, kep.scale)
            gyoker.updateMatrixWorld(true)
            // the centre line is the pen's own axis (a line from where the sheet lay to where it is now would run behind the sheet): from the tip up past the pen's top; the
            // piece behind the sheet is cut away below, so it shows over the sheet's edge
            const tollTest = csomo('g_toll')
            const tp = csucsok(tollTest)
            const tk = tp.reduce((a, q) => a.add(q), new V3()).divideScalar(tp.length)
            const ty0 = Math.min(...tp.map((q) => q.y))
            const ty1 = Math.max(...tp.map((q) => q.y))
            tengely = [new V3(tk.x, ty0, tk.z), new V3(tk.x, ty1 + 0.05, tk.z)]
            // the first balloon marks the sheet, the second the plotter's body (the spot where the sheet lay is bare desk now, and the pen stands half behind the sheet)
            const test = csomo('g_test')
            jel.push([kozep(kep), csucsok(kep)], [kozep(test), csucsok(test)])
          } else {
            const kij = csomo('o_kijelzo')
            const n = normal(kij)
            const elotte = kozep(kij)
            mozgat(kij, n.clone().multiplyScalar(0.14))
            const csik = csomo('o_csik')
            const csikElotte = kozep(csik)
            mozgat(csik, new V3(0, 0.09, 0))
            tengely = [elotte.clone().addScaledVector(n, -0.3), kozep(kij)]
            jel.push([kozep(kij), csucsok(kij)], [csikElotte.clone().add(new V3(0, 0.09, 0)), csucsok(csik)])
          }
          // the frame: the visible part's box, a little loose
          const pontok = []
          gyoker.traverse((x) => {
            let lathato = true
            for (let y = x; y; y = y.parent) if (!y.visible) lathato = false
            if (!lathato || !x.isMesh || x.isLineSegments2 || x.geometry.type === 'PlaneGeometry') return
            const p = x.geometry.attributes.position
            const lepes = Math.max(1, Math.floor(p.count / 400))
            for (let i = 0; i < p.count; i += lepes) pontok.push(new V3().fromBufferAttribute(p, i).applyMatrix4(x.matrixWorld))
          })
          for (const t of tengely) pontok.push(t)
          const inv = kamera.matrixWorldInverse
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
          for (const q of pontok) {
            const v = q.clone().applyMatrix4(inv)
            x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
          }
          const aranyCanvas = W / H
          const fel = Math.max((y1 - y0) / 2, (x1 - x0) / 2 / aranyCanvas) * 1.32
          // (the module's own resize observer resets the view once after the hook: the view is set again after the start, window.__beallit)
          window.__beallit = () => (tarolo.querySelector('.jelenet3d-ballonok')?.remove(), scene.children.forEach((c) => c.isMesh && c.geometry.type === 'SphereGeometry' && (c.visible = false)), k.nezet((x0 + x1) / 2, (y0 + y1) / 2, fel))
          window.__beallit()
          // the overlay is measured here and drawn by the page: the dash-dot centre line (in the pieces that show; it runs behind the drawn-out layer, so it is cut where that layer's outline
          // covers it and never crosses the screen's picture: the review of 2026-12-16) and two balloons with leader lines
          const fedes = { tengely: [], ballonok: [] }
          const kep0 = k.kepre(tengely[0])
          const kep1 = k.kepre(tengely[1])
          const takart = burok(jel[0][1].map((q) => k.kepre(q)))
          /** The parts of the segment a -> b that lie outside the convex polygon (Cyrus-Beck): the centre line's visible pieces. */
          const kivul = (a, b, poli) => {
            let teruletElojel = 0
            for (let i = 0; i < poli.length; i++) {
              const p = poli[i]
              const q = poli[(i + 1) % poli.length]
              teruletElojel += p.x * q.y - q.x * p.y
            }
            const e = Math.sign(teruletElojel) || 1
            const d = { x: b.x - a.x, y: b.y - a.y }
            let be = -Infinity
            let ki = Infinity
            for (let i = 0; i < poli.length; i++) {
              const p = poli[i]
              const q = poli[(i + 1) % poli.length]
              const el = { x: q.x - p.x, y: q.y - p.y }
              const n0 = e * (el.x * (a.y - p.y) - el.y * (a.x - p.x))
              const n1 = e * (el.x * d.y - el.y * d.x)
              if (Math.abs(n1) < 1e-9) {
                if (n0 < 0) return [[0, 1]]
                continue
              }
              const t = -n0 / n1
              if (n1 > 0) be = Math.max(be, t)
              else ki = Math.min(ki, t)
            }
            if (!(be < ki) || ki <= 0 || be >= 1) return [[0, 1]]
            const reszek = []
            if (be > 0) reszek.push([0, be])
            if (ki < 1) reszek.push([ki, 1])
            return reszek
          }
          const r1 = (n) => Math.round(n * 10) / 10
          for (const [t0, t1] of kivul(kep0, kep1, takart)) {
            fedes.tengely.push([r1(kep0.x + (kep1.x - kep0.x) * t0), r1(kep0.y + (kep1.y - kep0.y) * t0), r1(kep0.x + (kep1.x - kep0.x) * t1), r1(kep0.y + (kep1.y - kep0.y) * t1)])
          }
          // the balloons stand in the margins, beside the object's box: the first on the right, the second on the left, at the height of the point they mark
          let sx0 = Infinity, sx1 = -Infinity
          for (const q of pontok) {
            const e = k.kepre(q)
            sx0 = Math.min(sx0, e.x); sx1 = Math.max(sx1, e.x)
          }
          // a leader line ends at the edge of the part it marks, on the balloon's side, never across the part's face (the facelift of 2026-12-16: the lines ran over the screen)
          jel.forEach(([p, resze], i) => {
            const kozepe = k.kepre(p)
            let px0 = Infinity, px1 = -Infinity, py0 = Infinity, py1 = -Infinity
            for (const q of resze) {
              const e = k.kepre(q)
              px0 = Math.min(px0, e.x); px1 = Math.max(px1, e.x); py0 = Math.min(py0, e.y); py1 = Math.max(py1, e.y)
            }
            const ay = Math.min(py1 - 3, Math.max(py0 + 3, kozepe.y))
            // the end is where the part's outline (its hull on the picture) crosses that height on the balloon's side, not the box's side: a tilted sheet's corner sticks out of its
            // box, and the box's edge there is bare desk (the review of 2026-12-17)
            const kerulet = burok(resze.map((q) => k.kepre(q)))
            const metsz = []
            for (let j = 0; j < kerulet.length; j++) {
              const p0 = kerulet[j]
              const p1 = kerulet[(j + 1) % kerulet.length]
              if (p0.y !== p1.y && (p0.y - ay) * (p1.y - ay) <= 0) metsz.push(p0.x + ((ay - p0.y) / (p1.y - p0.y)) * (p1.x - p0.x))
            }
            const szel = metsz.length ? (i === 0 ? Math.max(...metsz) : Math.min(...metsz)) : i === 0 ? px1 : px0
            const a = { x: i === 0 ? szel - 3 : szel + 3, y: ay }
            const bx = i === 0 ? Math.min(W - 26, sx1 + 34) : Math.max(26, sx0 - 34)
            const by = Math.min(H - 26, Math.max(26, a.y + (i === 0 ? -34 : 34)))
            const d = Math.hypot(a.x - bx, a.y - by) || 1
            fedes.ballonok.push({ n: i + 1, bx: r1(bx), by: r1(by), ax: r1(a.x), ay: r1(a.y), ex: r1(bx + ((a.x - bx) / d) * 16), ey: r1(by + ((a.y - by) / d) * 16) })
          })
          window.__fedes = fedes
          renderer.domElement.className = 's-vaszon'
        },
      })
      for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r))
      window.__beallit()
      await new Promise((r) => requestAnimationFrame(r))
      return true
    },
    { W, H, resz, url: `/vilag/${vilagFajl}`, tema },
  )
  void png
  const fedes = await lap.evaluate(() => window.__fedes)
  if (tema === 'vilagos') fedesek[resz] = fedes
  else if (JSON.stringify(fedes) !== JSON.stringify(fedesek[resz])) throw new Error(`${resz}: the dark still's overlay differs from the light one's`)
  const kep = await lap.screenshot({ clip: { x: 0, y: 0, width: W, height: H }, omitBackground: true })
  // re-encode as WebP in the browser: the 2x picture as shot, and a 1x copy made from it
  const webp = await lap.evaluate(
    async ({ b64, W, H }) => {
      const img = new Image()
      img.src = `data:image/png;base64,${b64}`
      await img.decode()
      const kodol = async (w, h, q) => {
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const g = c.getContext('2d')
        g.imageSmoothingQuality = 'high'
        g.drawImage(img, 0, 0, w, h)
        const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', q))
        const buf = new Uint8Array(await blob.arrayBuffer())
        let s = ''
        for (const x of buf) s += String.fromCharCode(x)
        return btoa(s)
      }
      return { x2: await kodol(W * 2, H * 2, 0.82), x1: await kodol(W, H, 0.85) }
    },
    { b64: kep.toString('base64'), W, H },
  )
  fs.writeFileSync(path.join(ki, `${resz}${utotag}-2x.webp`), Buffer.from(webp.x2, 'base64'))
  fs.writeFileSync(path.join(ki, `${resz}${utotag}-1x.webp`), Buffer.from(webp.x1, 'base64'))
  console.log(`${resz} (${tema}): ${path.relative(root, ki)}/${resz}${utotag}-1x.webp ${Buffer.from(webp.x1, 'base64').length} B, ${resz}${utotag}-2x.webp ${Buffer.from(webp.x2, 'base64').length} B`)
  await lap.close()
}
await bongeszo.close()
// the overlays the pages draw over the stills (the page's own SVG: ReszHos in src/site/asztal/Reszek.tsx)
const adat = `// The overlay of each part page's still: the dash-dot centre line (the pieces of it that show) and the two numbered balloons with their leader lines, in the still's own 480 x 440 box.
// GENERATED by scripts/allokep.mjs together with public/allo/*.webp (the two must be made in the same run); do not edit by hand. The page draws it as inline SVG over the picture
// (ReszHos), so it can be drawn in once the still has formed (src/site/asztal/mozdulat-resz.css, 06) and stays crisp at any pixel ratio.
export interface AlloBallon {
  /** The balloon's number (1, 2), its centre, the point it marks, and where its leader line leaves the balloon's edge. */
  readonly n: number
  readonly bx: number
  readonly by: number
  readonly ax: number
  readonly ay: number
  readonly ex: number
  readonly ey: number
}
export interface AlloFedes {
  /** The centre line's visible pieces: x1, y1, x2, y2 (the first piece starts at the line's start). */
  readonly tengely: readonly (readonly [number, number, number, number])[]
  readonly ballonok: readonly AlloBallon[]
}
export const ALLO_FEDES: Record<'weboldal' | 'mernoki', AlloFedes> = {
${Object.entries(fedesek).map(([r, f]) => `  ${r}: ${JSON.stringify(f).replace(/"(\w+)":/g, '$1:')},\n`).join('')}}
`
// (only for the default output folder: a run into another folder is a trial and must not touch the page's data)
if (ki === path.join(root, 'public/allo')) {
  fs.writeFileSync(path.join(root, 'src/site/asztal/allo-adat.ts'), adat)
  console.log('src/site/asztal/allo-adat.ts written')
}
