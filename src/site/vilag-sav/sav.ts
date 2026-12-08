// DOM builder and event wiring of the world home page's unified control bar.

import { VILAG_SAV } from '../../content/vilag-sav.ts'
import { savNezet } from './nezet.ts'
import css from './sav.css?inline'
import menuCss from '../tema-menu.css?inline'
import { temaMenu } from '../tema-tar.ts'
import type { Sav, SavHely, SavVezerlo } from './tipusok.ts'

function kulcsGombEpit(felirat: string, vsav: string, kezdoSzo?: string): { gomb: HTMLButtonElement; szo: HTMLSpanElement | null } {
  const gomb = document.createElement('button')
  gomb.type = 'button'
  gomb.className = 'vsav-kulcs'
  gomb.setAttribute('role', 'switch')
  gomb.setAttribute('aria-checked', 'false')
  gomb.setAttribute('data-vsav', vsav)
  gomb.textContent = felirat
  if (kezdoSzo === undefined) return { gomb, szo: null }
  const szo = document.createElement('span')
  szo.className = 'vsav-szo'
  szo.setAttribute('aria-hidden', 'true')
  szo.textContent = kezdoSzo
  gomb.append(szo)
  return { gomb, szo }
}

export function savEpit(vezerlo: SavVezerlo, hely?: SavHely): Sav {
  const cel = hely ?? { szulo: document.body, elott: document.body.firstChild }
  const stilus = document.createElement('style')
  stilus.setAttribute('data-vilag-sav-stilus', '')
  stilus.textContent = menuCss + css
  document.body.append(stilus)

  const ac = new AbortController()
  const { signal } = ac

  const gyoker = document.createElement('div')
  gyoker.className = 'vsav'
  gyoker.setAttribute('data-vilag-sav', '')

  const sor = document.createElement('header')
  sor.className = 'vsav-sor'

  // the site's name, as the first thing in the bar (text, not a link: the first Tab stop stays the plain-view key)
  const marka = document.createElement('span')
  marka.className = 'vsav-marka'
  marka.textContent = VILAG_SAV.marka

  const simaGomb = document.createElement('button')
  simaGomb.type = 'button'
  simaGomb.className = 'lnk tlnk vsav-sima'
  simaGomb.setAttribute('data-vsav', 'sima')
  simaGomb.setAttribute('data-vilag-sima', '')
  simaGomb.textContent = VILAG_SAV.sima
  simaGomb.addEventListener('click', () => { vezerlo.simaNezet() }, { signal })

  const menuGomb = document.createElement('button')
  menuGomb.type = 'button'
  menuGomb.className = 'vsav-kulcs vsav-menu-gomb'
  menuGomb.setAttribute('aria-expanded', 'false')
  menuGomb.setAttribute('aria-controls', 'vsav-menu')
  menuGomb.setAttribute('data-vsav', 'menu')
  menuGomb.textContent = VILAG_SAV.menuGomb

  const menuElem = document.createElement('div')
  menuElem.className = 'vsav-menu'
  menuElem.id = 'vsav-menu'

  const menuAllit = (nyitva: boolean) => {
    menuGomb.setAttribute('aria-expanded', nyitva ? 'true' : 'false')
    if (nyitva) menuElem.setAttribute('data-nyitva', '')
    else menuElem.removeAttribute('data-nyitva')
  }
  menuGomb.addEventListener('click', () => { menuAllit(!menuElem.hasAttribute('data-nyitva')) }, { signal })

  const menuNav = document.createElement('nav')
  menuNav.setAttribute('aria-label', VILAG_SAV.menuNev)
  for (const elem of VILAG_SAV.menu) {
    const a = document.createElement('a')
    a.className = 'lnk'
    a.href = elem.href
    a.textContent = elem.felirat
    a.addEventListener('click', () => { menuAllit(false) }, { signal })
    menuNav.append(a)
  }

  const kulcsok = document.createElement('div')
  kulcsok.className = 'vsav-kulcsok'
  kulcsok.setAttribute('role', 'group')
  kulcsok.setAttribute('aria-label', VILAG_SAV.kulcsokNev)

  const mozgas = kulcsGombEpit(VILAG_SAV.mozgas, 'mozgas', VILAG_SAV.allapot.be)
  mozgas.gomb.setAttribute('aria-checked', 'true')
  const hang = kulcsGombEpit(VILAG_SAV.hang, 'hang', VILAG_SAV.allapot.ki)
  kulcsok.append(mozgas.gomb, hang.gomb)

  // the "Téma" key opens the menu of the palette and of light / dark / system (src/site/tema-tar.ts); it sits in a relative wrapper, the panel opens under it
  const temaVezerlo = vezerlo.tema
  if (temaVezerlo) {
    const hely = document.createElement('span')
    hely.className = 'tmenu-wrap'
    const temaGomb = document.createElement('button')
    temaGomb.type = 'button'
    temaGomb.className = 'vsav-kulcs vsav-tema'
    temaGomb.setAttribute('data-vsav', 'tema')
    const minta = document.createElement('span')
    minta.className = 'tmenu-sw'
    minta.setAttribute('data-paletta', 'aranypor')
    minta.setAttribute('aria-hidden', 'true')
    temaGomb.append(minta, VILAG_SAV.tema.gomb)
    hely.append(temaGomb)
    kulcsok.append(hely)
    temaMenu(temaGomb, VILAG_SAV.tema, (t) => temaVezerlo.allit(t), signal)
  }

  menuElem.append(menuNav, kulcsok)
  // the language switch: a copy of the plain header's pair (the page's own words, link and live gate); none where the page has none. It is the LAST thing in the bar's markup, so that the second Tab stop stays
  // "Sima nézet" (contract K1: the way out of the world comes before anything else); the CSS puts it where the eye wants it (last from 700 px, right after the name on a phone)
  const nyelvForras = document.querySelector<HTMLElement>('.hdr .nyelv')
  const nyelv = nyelvForras ? (nyelvForras.cloneNode(true) as HTMLElement) : null
  if (nyelv) nyelv.classList.add('vsav-nyelv')
  sor.append(marka, simaGomb, menuGomb, menuElem, ...(nyelv ? [nyelv] : []))

  const fejezetekNav = document.createElement('nav')
  fejezetekNav.className = 'vsav-fejezetek'
  fejezetekNav.setAttribute('aria-label', VILAG_SAV.fejezetekNev)
  const fejezetLista = document.createElement('ol')
  const fejezetGombok: HTMLButtonElement[] = []
  // one key per chapter (savNezet groups the works station's five stops into one)
  const fejezetKulcsok = savNezet({ megallok: vezerlo.megallok(), aktualis: '', szunetel: false, hangBe: false }).fejezetek
  for (const m of fejezetKulcsok) {
    const li = document.createElement('li')
    const gomb = document.createElement('button')
    gomb.type = 'button'
    gomb.className = 'vsav-fejezet'
    gomb.setAttribute('data-megallo', m.id)
    gomb.textContent = m.cim
    const id = m.id
    gomb.addEventListener('click', () => {
      vezerlo.ugrik(id)
      // Move focus to the target stop so the next Tab continues from there instead of scrolling back to the top.
      const el = document.querySelector<HTMLElement>(`[data-vilag-megallo="${id}"]`)
      if (el) {
        if (!el.hasAttribute('tabindex')) el.tabIndex = -1
        el.focus({ preventScroll: true })
      }
    }, { signal })
    li.append(gomb)
    fejezetLista.append(li)
    fejezetGombok.push(gomb)
  }
  fejezetekNav.append(fejezetLista)
  gyoker.append(sor, fejezetekNav)
  cel.szulo.insertBefore(gyoker, cel.elott)

  const frissit = () => {
    const n = savNezet({
      megallok: vezerlo.megallok(),
      aktualis: vezerlo.aktualis(),
      szunetel: vezerlo.szunetel(),
      hangBe: vezerlo.hangBe(),
    })
    mozgas.gomb.setAttribute('aria-checked', String(n.mozgas.be))
    if (mozgas.szo) mozgas.szo.textContent = n.mozgas.szo
    hang.gomb.setAttribute('aria-checked', String(n.hang.be))
    if (hang.szo) hang.szo.textContent = n.hang.szo
    fejezetekNav.style.setProperty('--vsav-haladas', String(n.haladas))
    let aktGomb: HTMLButtonElement | null = null
    for (let i = 0; i < fejezetGombok.length; i++) {
      const gomb = fejezetGombok[i]!
      if (i === n.aktualisIndex) {
        gomb.setAttribute('aria-current', 'step')
        aktGomb = gomb
      } else {
        gomb.removeAttribute('aria-current')
      }
    }
    if (aktGomb && (window.innerWidth < 700 || fejezetLista.scrollWidth > fejezetLista.clientWidth)) {
      fejezetLista.scrollLeft = Math.max(0, aktGomb.offsetLeft - (fejezetLista.clientWidth - aktGomb.offsetWidth) / 2)
    }
  }

  mozgas.gomb.addEventListener('click', () => {
    vezerlo.szunet(!vezerlo.szunetel())
    frissit()
  }, { signal })

  let hangFuto = false
  hang.gomb.addEventListener('click', async () => {
    if (hangFuto) return
    hangFuto = true
    try {
      hang.gomb.setAttribute('aria-busy', 'true')
      await vezerlo.hang(!vezerlo.hangBe())
    } catch {
      /* rejected sound toggle still refreshes the bar */
    } finally {
      hangFuto = false
      hang.gomb.removeAttribute('aria-busy')
      frissit()
    }
  }, { signal })

  const escapeKezelo = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    const celElem = e.target instanceof Node ? e.target : null
    const aktiv = document.activeElement
    const benne =
      aktiv === menuGomb ||
      (aktiv !== null && menuElem.contains(aktiv)) ||
      celElem === menuGomb ||
      (celElem !== null && menuElem.contains(celElem))
    if (benne) {
      menuAllit(false)
      menuGomb.focus()
    }
  }
  gyoker.addEventListener('keydown', escapeKezelo, { signal })

  const leiratkozas = vezerlo.figyel(frissit)
  frissit()

  let megsemmisitve = false
  return {
    gyoker,
    frissit,
    megsemmisit() {
      if (megsemmisitve) return
      megsemmisitve = true
      ac.abort()
      leiratkozas()
      gyoker.remove()
      stilus.remove()
    },
  }
}
