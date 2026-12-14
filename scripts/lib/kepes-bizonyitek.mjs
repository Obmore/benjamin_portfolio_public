// The plan and the contact sheet of scripts/kepes-bizonyitek.mjs, kept apart from the browser so that scripts/kepes-bizonyitek.test.mjs can check them.

// The four views every visible change is shown in (DESIGN.md, section 7): the desktop in world mode and as the fallback, the phone with touch and as the fallback.
export const NEZETEK = [
  { nev: 'asztali-vilag', szelesseg: 1440, magassag: 900, mozgas: 'no-preference', erintes: false, vilag: true },
  { nev: 'asztali-tartalek', szelesseg: 1440, magassag: 900, mozgas: 'reduce', erintes: false, vilag: false },
  { nev: 'telefon', szelesseg: 390, magassag: 844, mozgas: 'no-preference', erintes: true, vilag: false },
  { nev: 'telefon-tartalek', szelesseg: 390, magassag: 844, mozgas: 'reduce', erintes: true, vilag: false },
]

const SUGO = `usage: node scripts/kepes-bizonyitek.mjs [--alap URL] [--elotte URL] [--ki DIR] [--dsf 1|2] [--nezet NAME,...] [--egesz] PATH...
  --alap    the site to shoot (default http://localhost:4173, the one \`npx vite preview\` serves after \`npm run build\`)
  --elotte  a second site shot the same way, shown on the left as "before" (e.g. https://preview.ottbenjamin.hu)
  --ki      output folder (default tmp/bizonyitek)
  --dsf     device scale factor: 1 for an agent's own look (default), 2 for pictures a person sees
  --nezet   only these views: ${NEZETEK.map((n) => n.nev).join(', ')}
  --egesz   the whole page instead of the first screen
  PATH      site paths such as / /en/ /munkaim/ (default /)`

export class ArgHiba extends Error {}

export function argumentumok(argv) {
  const a = { alap: 'http://localhost:4173', elotte: null, ki: 'tmp/bizonyitek', dsf: 1, nezetek: NEZETEK, egesz: false, utak: [] }
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i]
    const ertek = () => {
      const v = argv[++i]
      if (v === undefined || v.startsWith('--')) throw new ArgHiba(`${x} needs a value\n${SUGO}`)
      return v
    }
    if (x === '--alap') a.alap = ertek()
    else if (x === '--elotte') a.elotte = ertek()
    else if (x === '--ki') a.ki = ertek()
    else if (x === '--dsf') {
      a.dsf = Number(ertek())
      if (a.dsf !== 1 && a.dsf !== 2) throw new ArgHiba(`--dsf is 1 or 2\n${SUGO}`)
    } else if (x === '--nezet') {
      const nevek = ertek().split(',')
      const ismeretlen = nevek.filter((n) => !NEZETEK.some((v) => v.nev === n))
      if (ismeretlen.length) throw new ArgHiba(`unknown view: ${ismeretlen.join(', ')}\n${SUGO}`)
      a.nezetek = NEZETEK.filter((v) => nevek.includes(v.nev))
    } else if (x === '--egesz') a.egesz = true
    else if (x === '--help' || x === '-h') throw new ArgHiba(SUGO)
    else if (x.startsWith('--')) throw new ArgHiba(`unknown option ${x}\n${SUGO}`)
    else if (!x.startsWith('/') || x.startsWith('//')) throw new ArgHiba(`a path starts with one "/": ${x}\n${SUGO}`)
    else a.utak.push(x)
  }
  if (!a.utak.length) a.utak = ['/']
  for (const u of [a.alap, a.elotte].filter(Boolean)) {
    if (!/^https?:\/\/[^/]/.test(u)) throw new ArgHiba(`not an http(s) address: ${u}\n${SUGO}`)
  }
  return a
}

// "/" -> "fooldal", "/en/munkaim/" -> "en-munkaim"
export function utNev(ut) {
  const n = ut.replace(/[?#].*$/, '').split('/').filter(Boolean).join('-')
  return n || 'fooldal'
}

// Every shot to take: each path in each view, from the "after" site and, when given, the "before" site.
// Two paths that give the same name ("/a/b" and "/a-b", or the same path with another query) get a running number, so no picture overwrites another.
export function terv({ alap, elotte, utak, nezetek }) {
  const forrasok = [['utana', alap], ...(elotte ? [['elotte', elotte]] : [])]
  const lovesek = []
  const hasznalt = new Map()
  for (const ut of utak) {
    const alapnev = utNev(ut)
    const db = (hasznalt.get(alapnev) ?? 0) + 1
    hasznalt.set(alapnev, db)
    const nev = db === 1 ? alapnev : `${alapnev}-${db}`
    for (const nezet of nezetek) {
      for (const [forras, gyoker] of forrasok) {
        lovesek.push({ forras, ut, nezet, url: new URL(ut, gyoker).href, fajl: `${forras}/${nev}--${nezet.nev}.png` })
      }
    }
  }
  return lovesek
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// One page that shows every shot, "before" on the left of "after" where both exist, with each page's console errors under its picture.
export function osszeveto(eredmenyek) {
  const sorok = new Map()
  for (const e of eredmenyek) {
    const kulcs = `${e.ut} · ${e.nezet.nev}`
    if (!sorok.has(kulcs)) sorok.set(kulcs, {})
    sorok.get(kulcs)[e.forras] = e
  }
  const cella = (e, cim) => {
    if (!e) return ''
    const hibak = e.hibak.length ? `<ul class="h">${e.hibak.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''
    const megj = e.megjegyzes ? `<p class="m">${esc(e.megjegyzes)}</p>` : ''
    return `<figure><figcaption>${cim}: <a href="${esc(e.url)}">${esc(e.url)}</a></figcaption><img src="${esc(e.fajl)}" alt="${esc(`${cim}: ${e.ut}, ${e.nezet.nev}`)}">${megj}${hibak}</figure>`
  }
  const torzs = [...sorok]
    .map(([kulcs, p]) => `<section><h2>${esc(kulcs)}</h2><div class="sor">${cella(p.elotte, 'Előtte')}${cella(p.utana, p.elotte ? 'Utána' : 'Kép')}</div></section>`)
    .join('\n')
  return `<!doctype html><html lang="hu"><meta charset="utf-8"><title>Képes bizonyíték</title>
<style>body{font:14px/1.4 system-ui,sans-serif;margin:24px;background:#111;color:#eee}h2{font-size:15px;margin:28px 0 8px}.sor{display:flex;gap:16px;align-items:flex-start}
figure{margin:0;flex:1;min-width:0}img{max-width:100%;border:1px solid #444}figcaption{margin-bottom:6px;color:#aaa}a{color:#9cf}.h{color:#f99}.m{color:#fc6}</style>
<h1>Képes bizonyíték</h1>
${torzs}
</html>
`
}
