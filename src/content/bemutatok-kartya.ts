import { VAT_LABEL, formatHuf } from '../data/pricing'
import { NYELV } from './nyelv'
import { JEL } from './fooldal'
import { KARTYAK, KARTYA_SZOVEG, UJ_KEP, ertekMegjelenik, kartyaErtekek, type KartyaId } from './bemutatok'
import { teny, type MunkaId } from './munkak'
import { GEPKONYV } from './szegmensek/gepkonyv'
import { LAPSZABASZAT } from './szegmensek/lapszabaszat'
import { TERMEKLEIRAS } from './szegmensek/termekleiras'

// What a demo card (src/site/elemek/BemutatoKartyak.tsx on /munkaim/, src/site/fooldal/BemutatokMegallo.tsx in the world's Bemutatók stop) shows besides the wording of src/content/bemutatok.ts:
// the one place both read it from, and the list of every string a card renders (the panel test checks the rendered page against it).

/** The time of a card's package, as its segment page states it (null: not stated yet; a demo without a package has no entry). */
export const SZEGMENS_IDO: Partial<Record<KartyaId, string | null>> = {
  'termekoldal-ellenorzo': TERMEKLEIRAS.belepo.ido,
  kezikonyv: GEPKONYV.belepo.ido,
  lapszabaszat: LAPSZABASZAT.belepo.ido,
}

/** What a card shows for one bemutató: the existing three come from the works' facts (name, address, picture) and the home page's wording; the new one carries its own (src/content/bemutatok.ts). */
export function kartyaAdat(id: KartyaId) {
  const a = KARTYAK[id]
  if (id === 'termekoldal-ellenorzo') {
    return { nev: a.nev ?? '', mireJo: a.mireJo ?? '', href: `/demos/${id}/`, kep: UJ_KEP }
  }
  const t = teny(id as MunkaId)
  const mondat = JEL.munkak.tetelek.find((m) => m.id === id)?.mondat
  if (!t.kep || !mondat) throw new Error(`BemutatoKartyak: a(z) ${id} bemutatónak nincs képe vagy főoldali mondata`)
  return { nev: t.nev, mireJo: mondat, href: t.href, kep: t.kep }
}

const NBSP = ' '

/** The price of a card as the page prints it (the amount of src/data/pricing.ts and the package's own suffix, without the VAT label), or null when the demo has no fixed package. */
function kartyaAr(id: KartyaId): string | null {
  const ar = kartyaErtekek(id, SZEGMENS_IDO[id]).ar
  const m = ertekMegjelenik(ar, true)
  return m.fajta === 'ertek' ? `${formatHuf(m.ertek.osszeg, NYELV, NBSP)}${m.ertek.utotag}` : null
}

/** Every string the cards of these demos render (the fixed wording, each card's own words, its price and its time): the panel test's list of approved texts. */
export function kartyaSzovegek(demok: readonly KartyaId[]): string[] {
  const T = KARTYA_SZOVEG
  const ki: string[] = [T.cim, T.bevezeto, T.fajta, T.ido, T.ar, T.proba, T.gomb, T.arNelkul.felirat, VAT_LABEL[NYELV]]
  for (const id of demok) {
    const k = kartyaAdat(id)
    ki.push(k.nev, k.mireJo)
    if (KARTYAK[id].uj) ki.push(T.uj)
    const ar = kartyaAr(id)
    if (ar) ki.push(ar)
    const ido = ertekMegjelenik(kartyaErtekek(id, SZEGMENS_IDO[id]).ido, true)
    if (ido.fajta === 'ertek') ki.push(ido.ertek)
  }
  return ki
}
