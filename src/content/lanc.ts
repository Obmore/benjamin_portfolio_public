// The measurement chain on the engineering page (src/site/asztal/Lanc.tsx): a small working model of what the page's own sentence says ("a mérésektől a webes felületig").
// DRAFT wording: new on 2026-12-29, waiting for the owner's approval (the pull request lists every line, Hungarian and English).
// What it claims is only what it does: the motor is made up, the message format and the check sum are computed in the visitor's browser (src/site/lanc-mag.ts). The three notes repeat the rules of the
// machine-data demo (public/demos/adatgyujto): it only reads, and the alarm ends two degrees under its limit. {hatar} and {vissza} are filled in from lanc-mag.ts.
// The English twin is src/content/en/lanc.ts.

export const LANC = {
  /** The home page's note on the drawing's cable (Asztal.tsx, Uzenet); its link carries `cim` and leads to the chain. */
  vezetek: 'Szimulált üzenet a vezetéken',
  cim: 'Próbálja ki: egy mérés útja',
  lead: 'Így jut el egy motor hőmérséklete a képernyőig. A motor kitalált, a számítás valódi. Húzza el a csúszkát, vagy kattintson egy lyukra a szalagon, és nézze meg, mi ér el a felületig.',
  gep: { cim: 'Gép', csuszka: 'Motor hőmérséklete', rajzAlt: 'Villanymotor oldalnézetben; a hűtőbordái a hőmérséklettel telnek meg.' },
  adat: {
    cim: 'Adat',
    sugo: 'Egy oszlop egy bájt, egy lyuk egy bit.',
    csoport: 'Az üzenet bitjei',
    /** The message's fields over their bytes: 1, 1, 1, 2 and 2 columns. */
    mezok: ['cím', 'funkció', 'hossz', 'mért érték', 'ellenőrző összeg'],
    bajt: 'bájt',
    bit: 'bit',
    ertek: 'Mért érték',
    osszeg: 'Ellenőrző összeg',
    szamolt: 'számolt',
    kapott: 'kapott',
  },
  itelet: {
    jo: 'Egyezik, az érték mehet tovább.',
    eldobva: 'Nem egyezik. Eldobva, az utolsó jó érték marad.',
    nincs: 'Nincs ellenőrzés, minden üzenet átmegy.',
    hamis: 'Nincs ellenőrzés, a hibás üzenet is átment.',
  },
  felulet: {
    cim: 'Felület',
    rendben: 'Rendben',
    riasztas: 'Riasztás',
    hatar: 'határ',
    grafikonAlt: 'Az utolsó 60 üzenet mért értékei a riasztási határral; a riasztás ideje vonalkázott.',
    szamlalok: ['Üzenet', 'Eldobva', 'Hamis érték a képernyőn'],
  },
  kapcsolok: { csoport: 'A próba kapcsolói', meres: 'Mérés', zavar: 'Zavar a vezetéken', ellenorzes: 'Ellenőrző összeg', be: 'BE', ki: 'KI' },
  miert: [
    { cim: 'Csak olvas', szoveg: 'A program kiolvassa a gép jeleit, de a vezérlésbe nem ír vissza.' },
    { cim: 'Hibás üzenetből nem lesz mérés', szoveg: 'A vezetéket zavar érheti. Kapcsolja ki az ellenőrző összeget, és meglátja, mi kerülne nélküle a képernyőre.' },
    { cim: 'A riasztás nem villog', szoveg: '{hatar} °C fölött indul, és csak {vissza} °C alatt szűnik meg, ezért a határ körül nem kapcsolgat.' },
  ],
  alairas: 'Az üzenet Modbus RTU formátumú, az ellenőrző összegét (CRC-16) az Ön böngészője számolja.',
  tovabb: 'Ugyanez három géppel, műszakjelentéssel',
}
