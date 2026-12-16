// The part pages' close-ups (public/allo/*.webp): one baked still of the 3D scene per part, in the part's colour, with the exploded view (a layer of the object drawn out along its
// axis, a dash-dot centre line that runs behind it, numbered balloons). The pictures are committed; nothing renders them at build time (DESIGN.md section 4a, owner decision 2026-12-14:
// "baked still with an exploded view, no live 3D on the part pages"; the look is the particle scene's, not a Cycles render).
//
//   npm run build && npx vite preview --port 4173 &      then      CHROMIUM=<browser binary> node scripts/allokep.mjs [--alap URL] [--ki public/allo]
//
// It opens /weboldal/ (for the page's tokens and balloon styles), starts the same scene module the home page loads (dist/vilag/vilag-*.js) in a transparent box with only the
// chosen part drawn, pulls the layers apart through the module's `kiegeszit` hook, draws the centre line and the balloons over it, shoots the box at 2x with a transparent
// background and re-encodes it as WebP (1x and 2x) in the browser itself, so the script needs nothing beyond Playwright. A software GPU draws the picture (that is fine: it is a
// picture, the light is the same); look at the files before committing them.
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
for (const resz of ['weboldal', 'mernoki']) {
  const lap = await bongeszo.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  await lap.goto(`${alap}/${resz}/`)
  await lap.evaluate(() => document.fonts.ready)
  const png = await lap.evaluate(
    async ({ W, H, resz, url }) => {
      document.body.innerHTML = ''
      document.documentElement.style.background = 'transparent'
      document.body.style.cssText = 'margin:0;background:transparent'
      const tarolo = document.createElement('div')
      tarolo.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;background:transparent`
      tarolo.innerHTML = '<style>.s-vaszon{position:absolute;inset:0;width:100%;height:100%}.s-ballonok{position:absolute;inset:0;width:100%;height:100%;overflow:visible}</style>'
      document.body.append(tarolo)
      const st = getComputedStyle(document.documentElement)
      const toll = (n) => st.getPropertyValue(n).trim()
      const NS = 'http://www.w3.org/2000/svg'
      const modul = await import(/* @vite-ignore */ url)
      const SZIN = { weboldal: toll('--jel'), mernoki: toll('--cian') }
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
          const GRUPPOK = { weboldal: ['laptop'], mernoki: ['muszer', 'panel'] }
          for (const n of ['laptop', 'muszer', 'panel']) gyoker.getObjectByName(n).visible = GRUPPOK[resz].includes(n)
          for (const c of scene.children) if (c !== gyoker && c.isPoints) c.visible = false
          for (const c of scene.children) if (c.isMesh && c.geometry.type === 'SphereGeometry') c.visible = false
          // the ground drawing (footprint and hatched shadow, drawn at renderOrder -0.5 straight into the scene) belongs to the instrument and the board only: none on the laptop's still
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
            const kep = csomo('m_kepernyo')
            const n = normal(kep)
            const elotte = kozep(kep)
            const helye = csucsok(kep)
            mozgat(kep, n.clone().multiplyScalar(0.16))
            tengely = [elotte.clone().addScaledVector(n, -0.3), kozep(kep)]
            jel.push([kozep(kep), csucsok(kep)], [elotte.clone(), helye])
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
          // the overlay: dash-dot centre line, two balloons with leader lines
          const svg = document.createElementNS(NS, 'svg')
          svg.setAttribute('class', 's-ballonok')
          svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
          svg.style.color = SZIN[resz]
          const kep0 = k.kepre(tengely[0])
          const kep1 = k.kepre(tengely[1])
          // the centre line runs behind the drawn-out layer: masked where that layer's outline covers it, so it never crosses the screen's picture (the review of 2026-12-16)
          const takart = burok(jel[0][1].map((q) => k.kepre(q)))
          svg.innerHTML =
            `<defs><mask id="s-tengely" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>` +
            `<polygon points="${takart.map((e) => `${e.x},${e.y}`).join(' ')}" fill="#000"/></mask></defs>` +
            `<line x1="${kep0.x}" y1="${kep0.y}" x2="${kep1.x}" y2="${kep1.y}" stroke="${toll('--tinta-halk')}" stroke-width="1" stroke-dasharray="18 4 2 4" mask="url(#s-tengely)"/>`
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
            const a = { x: i === 0 ? px1 - 3 : px0 + 3, y: Math.min(py1 - 3, Math.max(py0 + 3, kozepe.y)) }
            const bx = i === 0 ? Math.min(W - 26, sx1 + 34) : Math.max(26, sx0 - 34)
            const by = Math.min(H - 26, Math.max(26, a.y + (i === 0 ? -34 : 34)))
            const d = Math.hypot(a.x - bx, a.y - by) || 1
            svg.innerHTML += `<g class="r-ballon"><line x1="${bx + ((a.x - bx) / d) * 16}" y1="${by + ((a.y - by) / d) * 16}" x2="${a.x}" y2="${a.y}" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="${a.x}" cy="${a.y}" r="2.6" fill="currentColor"/><circle cx="${bx}" cy="${by}" r="16" fill="${toll('--papir')}" stroke="currentColor" stroke-width="1.4"/><text x="${bx}" y="${by + 1}" fill="currentColor" text-anchor="middle" dominant-baseline="central" font-family="Martian Mono, monospace" font-weight="500" font-size="13">${i + 1}</text></g>`
          })
          tarolo.append(svg)
          renderer.domElement.className = 's-vaszon'
        },
      })
      for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r))
      window.__beallit()
      await new Promise((r) => requestAnimationFrame(r))
      return true
    },
    { W, H, resz, url: `/vilag/${vilagFajl}` },
  )
  void png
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
  fs.writeFileSync(path.join(ki, `${resz}-2x.webp`), Buffer.from(webp.x2, 'base64'))
  fs.writeFileSync(path.join(ki, `${resz}-1x.webp`), Buffer.from(webp.x1, 'base64'))
  console.log(`${resz}: ${path.relative(root, ki)}/${resz}-1x.webp ${Buffer.from(webp.x1, 'base64').length} B, ${resz}-2x.webp ${Buffer.from(webp.x2, 'base64').length} B`)
  await lap.close()
}
await bongeszo.close()
