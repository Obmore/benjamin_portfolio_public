// Loads the world engine (the one lazy file vilag/vilag-<hash>.js, linked by URL: `virtual:vilag-url`) for a page's world controller: the home page's (vilag-fooldal.ts) and the subpages'
// (src/site/vilag-aloldal/). A module of its own, so that a subpage's world script does not pull in the home page's controller.
import vilagUrl from 'virtual:vilag-url'
import type { Beallitas, Vilag } from '../../vilag/tipusok.ts'

export interface VilagModul {
  keszit: (beallitas: Beallitas) => Vilag
}

/** Fetches and evaluates the world file. The signal aborts the download when the page goes plain (the deadline, the visitor's key, an error), so a stuck request does not linger. */
export async function modulBetolt(signal: AbortSignal): Promise<VilagModul> {
  if (import.meta.env.DEV) {
    return (await import(/* @vite-ignore */ vilagUrl)) as VilagModul
  }
  const res = await fetch(vilagUrl, { signal })
  if (!res.ok) throw new Error(`vilag: ${res.status}`)
  const szoveg = await res.text()
  const blobUrl = URL.createObjectURL(new Blob([szoveg], { type: 'text/javascript' }))
  try {
    return (await import(/* @vite-ignore */ blobUrl)) as VilagModul
  } finally {
    URL.revokeObjectURL(blobUrl)
  }
}
