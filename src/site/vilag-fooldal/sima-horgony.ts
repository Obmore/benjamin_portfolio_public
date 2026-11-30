// Checks whether a URL hash targets a section that only exists on the plain home page (#munkak, #retegek, and their legacy aliases).
// Kept in its own dependency-free module because src/site/main.ts imports it synchronously and must not pull the world timeline into the entry chunk.
export const SIMA_HORGONYOK = new Set([
  'munkak',
  'retegek',
  'munkaim',
  'projektek',
  'kompetenciak',
  'demok',
  'munka',
  'naplo',
  'muhely',
])

export function csakSimaHorgony(hash: string): boolean {
  let id = hash.startsWith('#') ? hash.slice(1) : hash
  if (!id) return false
  try {
    id = decodeURIComponent(id)
  } catch {
    /* malformed %-escape keeps the raw text */
  }
  if (SIMA_HORGONYOK.has(id)) return true
  if (typeof document === 'undefined') return false
  return !!document.getElementById(id)?.closest('#munkak, #retegek')
}
