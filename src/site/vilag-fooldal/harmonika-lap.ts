// The sections of a docked label as an accordion (owner pick 2026-12-07, concept B "Jelölők a világban", step 2 and after): in the world's docked column (cimkek-lap.ts, `data-cimke-dokk`) one section is
// open at a time and the others stand as their headings, so the column stays short and the world keeps the screen. The markup is the page's own (src/site/fooldal/*Megallo.tsx). This module makes each section's
// heading a button (`aria-expanded`) and sets `data-zarva` on the sections that are shut, which the stylesheet hides. It is built with the label layer on a pointer-and-hover screen only. The Bemutatók rows
// already carry `data-zarva` in the markup (the Gépadatok row open, the others shut, the try link still shown), and the Munkák stop's second area does too (the first area open, the other shut, its name and
// work links still shown), so the plain page, the poster and the touch layout show that without this module; the other stops' sections are open in the markup and stay open there. Destroying the accordion puts
// every section back to the state the markup had. Pointing at a shut section's heading still points at its works in the world (jelolok-lap.ts reads the whole block), and a marker of a shut section's part lights its heading.
/** A stop with sections: its blocks in the label, the heading of each (a direct child of the block) and the block open at first. */
interface Harmonika {
  megallo: string
  blokk: string
  fejlec: string
  /** The block open at first (an index), or null: every block shut. */
  nyitott: number | null
  /** A selector of the block that is open at first, when the build has it; otherwise `nyitott` decides. */
  elso?: string
  /** The fewest blocks the stop needs for an accordion (default 2); a stop with one block that can be shut alone says 1. */
  legalabb?: number
}

const HARMONIKAK: readonly Harmonika[] = [
  // Bizonyíték: the two areas; the first is open (and already open in the markup)
  { megallo: 'bizonyitek', blokk: '.vf-terulet', fejlec: '.vf-terulet-cim', nyitott: 0 },
  // Menetrend (the Bizalom stop's id): who it is for and who it is not for, the first open; the steps and the exit are the world's markers (the block is not an accordion section: it has no `data-szakasz`)
  { megallo: 'bizalom', blokk: '[data-szakasz]', fejlec: '.vf-cimke-szo', nyitott: 0 },
  // Eset: the mosaic's sentences and the Honlap game control are one block, shut at first; the case itself is not a block (it is the column)
  { megallo: 'honlap', blokk: '[data-szakasz]', fejlec: '.vf-cimke-szo', nyitott: null, legalabb: 1 },
  // Bemutatók: one row per demo; the one open at first is the demo whose real trace the world's ribbon draws (Gépadatok egy helyen), the first row if the build has not that demo
  { megallo: 'bemutatok', blokk: '.vf-kartya-szov', fejlec: 'h3', nyitott: 0, elso: '#vilag-bemutato-adatgyujto > .vf-kartya-szov' },
]

export interface HarmonikaReteg {
  /** Takes the buttons out and puts each section back to the state the markup had. */
  megsemmisit(): void
}

/** Builds the accordions of every stop that has one. A stop with fewer sections than it needs gets none. */
export function harmonikakEpit(): HarmonikaReteg {
  const ac = new AbortController()
  const { signal } = ac
  const gombok: { gomb: HTMLButtonElement; cim: HTMLElement; blokk: HTMLElement; zarvaIndul: boolean }[] = []

  for (const h of HARMONIKAK) {
    const blokkok = [...document.querySelectorAll<HTMLElement>(`[data-vilag-megallo="${h.megallo}"] ${h.blokk}`)]
    if (blokkok.length < (h.legalabb ?? 2)) continue
    const sajat: typeof gombok = []
    /** Opens section `nyitott` and shuts the others (null: all shut). */
    const allit = (nyitott: HTMLElement | null): void => {
      for (const g of sajat) {
        const be = g.blokk === nyitott
        g.blokk.toggleAttribute('data-zarva', !be)
        g.gomb.setAttribute('aria-expanded', String(be))
      }
    }
    for (const blokk of blokkok) {
      const cim = blokk.querySelector<HTMLElement>(`:scope > ${h.fejlec}`)
      if (!cim) continue
      const gomb = document.createElement('button')
      gomb.type = 'button'
      gomb.className = 'vf-szakasz-gomb'
      gomb.append(...cim.childNodes)
      cim.append(gomb)
      cim.classList.add('vf-fejlec')
      gomb.addEventListener('click', () => allit(blokk.hasAttribute('data-zarva') ? blokk : null), { signal })
      const g = { gomb, cim, blokk, zarvaIndul: blokk.hasAttribute('data-zarva') }
      sajat.push(g)
      gombok.push(g)
    }
    const elso = h.elso ? blokkok.find((b) => b.matches(h.elso as string)) : undefined
    allit(h.nyitott === null ? null : (elso ?? blokkok[h.nyitott] ?? blokkok[0] ?? null))
  }

  return {
    megsemmisit() {
      ac.abort()
      for (const g of gombok) {
        g.cim.append(...g.gomb.childNodes)
        g.gomb.remove()
        g.cim.classList.remove('vf-fejlec')
        g.blokk.toggleAttribute('data-zarva', g.zarvaIndul)
      }
      gombok.length = 0
    },
  }
}
