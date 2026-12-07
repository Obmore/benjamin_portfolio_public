// The areas of the Bizonyíték label as an accordion (owner pick 2026-12-07, concept B "Jelölők a világban", step 2): in the world's docked column (cimkek-lap.ts, `data-cimke-dokk`) one area is open at a
// time and the other stands as its heading alone, so the column stays short and the world keeps the screen. The markup is the page's own (src/site/fooldal/BizonyitekMegallo.tsx: every area's words are
// in it, open); this module only makes each area's heading a button (`aria-expanded`) and sets `data-zarva` on the areas that are shut, which the world's stylesheet hides. It is built with the label layer
// on a pointer-and-hover screen only; the plain page and the touch layout never get it, so there every area stays open as before. Pointing at a shut area's heading still points at its works in the world
// (jelolok-lap.ts reads the whole `.vf-terulet`), and a marker of a shut area's work lights its heading.
const TERULET = '[data-vilag-megallo="bizonyitek"] .vf-terulet'

export interface TeruletReteg {
  /** Opens every area again and takes the buttons out. */
  megsemmisit(): void
}

/** Builds the accordion over the stop's areas: the first one open, the others shut. Does nothing when the stop has fewer than two areas. */
export function teruletekEpit(): TeruletReteg {
  const teruletek = [...document.querySelectorAll<HTMLElement>(TERULET)]
  if (teruletek.length < 2) return { megsemmisit() {} }
  const ac = new AbortController()
  const { signal } = ac
  const gombok: { gomb: HTMLButtonElement; cim: HTMLElement; terulet: HTMLElement }[] = []

  /** Opens area `nyitott` and shuts the others (null: all shut). */
  const allit = (nyitott: HTMLElement | null): void => {
    for (const g of gombok) {
      const be = g.terulet === nyitott
      g.terulet.toggleAttribute('data-zarva', !be)
      g.gomb.setAttribute('aria-expanded', String(be))
    }
  }

  for (const terulet of teruletek) {
    const cim = terulet.querySelector<HTMLElement>('.vf-terulet-cim')
    if (!cim) continue
    const gomb = document.createElement('button')
    gomb.type = 'button'
    gomb.className = 'vf-terulet-gomb'
    gomb.append(...cim.childNodes)
    cim.append(gomb)
    gomb.addEventListener(
      'click',
      () => {
        allit(terulet.hasAttribute('data-zarva') ? terulet : null)
      },
      { signal },
    )
    gombok.push({ gomb, cim, terulet })
  }
  allit(teruletek[0])

  return {
    megsemmisit() {
      ac.abort()
      for (const g of gombok) {
        g.cim.append(...g.gomb.childNodes)
        g.gomb.remove()
        g.terulet.removeAttribute('data-zarva')
      }
      gombok.length = 0
    },
  }
}
