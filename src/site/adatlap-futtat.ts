// The site's own data sheet on the web page ("Ez a honlap", src/site/asztal/Reszek.tsx, Adatlap): what the visitor's own browser measured about this very page. Read from the browser's Performance
// entries only; nothing is sent and nothing is stored. A standalone module (`?worker&url`). The numbers follow the page: a picture that loads on scrolling is added when it arrives.
// What it leaves out rather than show wrong: the first text's time when the page was opened in the background (nothing is painted there), or in a browser without that entry.

const lap = document.querySelector<HTMLElement>('[data-adatlap]')
if (lap) {
  const hu = document.documentElement.lang === 'hu'
  const mezo = (i: number) => lap.querySelector<HTMLElement>(`[data-ertek="${i}"]`)!
  const oldal = performance.getEntriesByType('navigation')[0] as (PerformanceNavigationTiming & { activationStart?: number }) | undefined
  const fajlok = new Map<string, number>()
  const mashol = new Set<string>()
  // the size the file has on the wire, also when it came from the cache this time
  if (oldal) fajlok.set(oldal.name, oldal.encodedBodySize)

  const ir = () => {
    const kb = Math.round([...fajlok.values()].reduce((a, b) => a + b, 0) / 1024)
    // a file from the cache may come without its size (0): then the sum would be a flattering lie, so only the count stands
    const tar = [...fajlok.values()].some((m) => m === 0)
    mezo(1).textContent = (tar ? lap.dataset.tar! : lap.dataset.fajlok!).replace('{db}', String(fajlok.size)).replace('{kb}', String(kb))
    mezo(2).textContent = String(document.cookie.split(';').filter((s) => s.trim()).length)
    mezo(3).textContent = [...mashol].map((h) => (h.includes('umami') ? `${h} (${lap.dataset.meres})` : h)).join(', ') || lap.dataset.nincs!
  }

  const hatterben = document.visibilityState !== 'visible'
  mezo(0).parentElement!.hidden = hatterben || !PerformanceObserver.supportedEntryTypes?.includes('paint')
  const figyel = (type: string, f: (e: PerformanceEntry) => void) => {
    try {
      new PerformanceObserver((l) => {
        l.getEntries().forEach(f)
        ir()
      }).observe({ type, buffered: true })
    } catch {
      /* an older browser without this entry type */
    }
  }
  figyel('resource', (e) => {
    const cim = new URL(e.name, location.href)
    if (!/^https?:$/.test(cim.protocol)) return
    if (cim.origin === location.origin) fajlok.set(cim.href, (e as PerformanceResourceTiming).encodedBodySize)
    else mashol.add(cim.hostname)
  })
  figyel('paint', (e) => {
    if (e.name !== 'first-contentful-paint' || hatterben) return
    const mp = Math.max(0, e.startTime - (oldal?.activationStart ?? 0)) / 1000
    mezo(0).textContent = `${mp.toFixed(2).replace('.', hu ? ',' : '.')} s`
  })
  ir()
  lap.dataset.kesz = ''
}
