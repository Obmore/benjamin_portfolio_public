// Pure view-state derivation for the world home page's control bar: no DOM, no side effects.

import { VILAG_SAV } from '../../content/vilag-sav.ts'
import type { SavMegallo } from './tipusok.ts'

export interface SavAllapot { megallok: readonly SavMegallo[]; aktualis: string; szunetel: boolean; hangBe: boolean; sotet: boolean | null }
export interface KulcsNezet { be: boolean; szo: string }
export interface FejezetNezet { id: string; cim: string; aktualis: boolean }
export interface SavNezet { fejezetek: FejezetNezet[]; aktualisIndex: number; haladas: number; mozgas: KulcsNezet; hang: KulcsNezet; tema: KulcsNezet | null }

function kulcs(be: boolean): KulcsNezet {
  return { be, szo: be ? VILAG_SAV.allapot.be : VILAG_SAV.allapot.ki }
}

export function savNezet(a: SavAllapot): SavNezet {
  // one key per chapter: stops that share a `fejezet` (the works station's five works) are the key of the first of them, and any of them makes that key current
  const kulcsok: SavMegallo[] = []
  const kulcsIndex = a.megallok.map((m) => {
    const f = m.fejezet ?? m.id
    let i = kulcsok.findIndex((k) => (k.fejezet ?? k.id) === f)
    if (i < 0) {
      kulcsok.push(m)
      i = kulcsok.length - 1
    }
    return i
  })
  const n = kulcsok.length
  const talalt = a.megallok.findIndex((m) => m.id === a.aktualis)
  const aktualisIndex = n === 0 ? -1 : talalt >= 0 ? kulcsIndex[talalt]! : 0
  const fejezetek: FejezetNezet[] = kulcsok.map((m, i) => ({
    id: m.id,
    cim: m.cim,
    aktualis: i === aktualisIndex,
  }))
  const haladas = n >= 2 && aktualisIndex >= 0 ? aktualisIndex / (n - 1) : 0
  return {
    fejezetek,
    aktualisIndex,
    haladas,
    mozgas: kulcs(!a.szunetel),
    hang: kulcs(a.hangBe),
    tema: a.sotet === null ? null : kulcs(a.sotet),
  }
}
