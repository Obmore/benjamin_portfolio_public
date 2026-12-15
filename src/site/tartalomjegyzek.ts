// The contents list of a legal page (DESIGN.md 3e): built from the page's own `<h2 id="…">` headings, so it cannot drift from them. The build puts it where a template holds
// `<!--toc:Label-->` (vite.config.ts); a heading without an id is a build error (a list entry must lead somewhere). Plain HTML: a `<details>` that the page script (jogi.ts) opens on a
// wide screen, where the list stands beside the text and follows the reading.

const entities = (t: string) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
const escape = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export interface Tetel {
  id: string
  /** The chapter's number as in the heading ("1. A felek" -> 1), or its place in the list when the heading has none. */
  szam: number
  cim: string
}

/** The `<h2 id>` headings of the page's article, in order. A heading without an id throws. */
export function fejezetek(html: string): Tetel[] {
  const cikk = html.match(/<article class="pr-szoveg">([\s\S]*?)<\/article>/)?.[1] ?? ''
  const lista: Tetel[] = []
  for (const m of cikk.matchAll(/<h2(?:\s+id="([^"]*)")?[^>]*>([\s\S]*?)<\/h2>/g)) {
    const szoveg = entities(m[2].replace(/<[^>]+>/g, '').trim())
    if (!m[1]) throw new Error(`tartalomjegyzek: the heading "${szoveg}" has no id`)
    const szam = szoveg.match(/^(\d+)\.\s+/)
    lista.push({ id: m[1], szam: szam ? Number(szam[1]) : lista.length + 1, cim: szam ? szoveg.slice(szam[0].length) : szoveg })
  }
  return lista
}

/** The list's HTML for the page, with the label (the page's own wording). */
export function tartalomjegyzek(html: string, cimke: string): string {
  const t = fejezetek(html)
  if (t.length === 0) throw new Error('tartalomjegyzek: no <h2 id> heading in the article')
  const sorok = t.map((x) => `<li><a href="#${x.id}"><code aria-hidden="true">${String(x.szam).padStart(2, '0')}</code> ${escape(x.cim)}</a></li>`).join('')
  return `<nav class="toc" aria-label="${escape(cimke)}"><details class="toc-d"><summary>${escape(cimke)}</summary><ol role="list">${sorok}</ol></details></nav>`
}
