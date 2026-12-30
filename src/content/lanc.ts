// The measurement chain on the engineering page (src/site/asztal/Lanc.tsx): a small working model of what the page's own sentence says ("a mérésektől a webes felületig").
// DRAFT wording: new on 2026-12-29, waiting for the owner's approval (the pull request lists every line, Hungarian and English).
// What it claims is only what it does: the motor is made up, the message format and the check sum are computed in the visitor's browser (src/site/lanc-mag.ts). The three notes repeat the rules of the
// machine-data demo (public/demos/adatgyujto): it only reads, and the alarm ends two degrees under its limit. {hatar} and {vissza} are filled in from lanc-mag.ts.
// The English twin is src/content/en/lanc.ts.

export const LANC = {
  /** The home page's note on the drawing's cable (Asztal.tsx, Uzenet); its link leads to the chain. */
  vezetek: 'Szimulált üzenet a vezetéken',
  /** On the note: what the check sum says, and the button that damages the answer in one bit. */
  jegyzet: { jo: 'Az ellenőrző összeg egyezik.', hibas: 'A program észrevette a hibát, az utolsó jó érték marad.', ront: 'Küldjön egy hibás üzenetet', link: 'A teljes mérési lánc' },
  /** The home page's drawing (Asztal.tsx, Sor): the slider's name and the drawing's text alternative. */
  sor: { huzza: 'Húzza el: a motor hőmérséklete', alt: 'Villanymotor, egy kis doboz és laptop, kábellel összekötve: az OB jelű dobozban futó program ellenőrzi a motoron lévő hőmérő üzenetét, a laptop megmutatja az értéket.', lepesek: ['A\u00a0hőmérő mér,', 'a programom ellenőriz,', 'a\u00a0böngésző megmutatja.'] },
  cim: 'Próbálja ki: egy mérés útja',
  lead: 'Ha zavar éri a vezetéket, hamis hőmérséklet kerülhet a képernyőre. Itt kipróbálhatja, hogyan szűri ki a program. A motor kitalált, a számítás valódi.',
  /** Only where the script runs. */
  teendo: 'Húzza el a csúszkát, vagy kattintson egy lyukra a szalagon.',
  gep: { cim: 'Gép', most: 'A motor most', csuszka: 'Beállított hőmérséklet', rajzAlt: 'Villanymotor oldalnézetben; a hűtőbordái a hőmérséklettel telnek meg.' },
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
    nincs: 'Nincs ellenőrzés, az érték mehet tovább.',
    hamis: 'Nincs ellenőrzés, a hibás üzenet is átment.',
    idegen: 'Nem erre a kérdésre jött válasz. Eldobva.',
  },
  felulet: {
    cim: 'Felület',
    rendben: 'Rendben',
    riasztas: 'Riasztás',
    nincsFriss: 'Nincs friss adat',
    friss: 'Friss érték',
    /** {n}: how many messages were dropped since. */
    regi: 'Utolsó jó érték, {n} üzenet óta',
    tengely: ['−60 üzenet', 'most'],
    hatar: 'határ',
    grafikonAlt: 'Az utolsó 60 üzenet mért értékei a riasztási határral; a riasztás ideje vonalkázott.',
    szamlalok: ['Üzenet', 'Eldobva', 'Hamis érték a képernyőn'],
  },
  kapcsolok: { csoport: 'A próba kapcsolói', meres: 'Mérés', zavar: 'Zavar a vezetéken', ellenorzes: 'Ellenőrző összeg', be: 'BE', ki: 'KI' },
  miert: [
    { cim: 'Csak olvas', szoveg: 'A program kiolvassa a gép jeleit, de a vezérlésbe nem ír vissza.' },
    { cim: 'A sérült üzenetet kiszűri', szoveg: 'Ennél az üzenetnél minden legfeljebb három bites hiba kiderül. Kapcsolja ki az ellenőrző összeget, és meglátja, mi kerülne nélküle a képernyőre.' },
    { cim: 'A riasztás nem villog', szoveg: '{hatar} °C fölött indul, és csak {vissza} °C alatt szűnik meg, ezért a határ körül nem kapcsolgat.' },
  ],
  alairas: 'Az üzenet Modbus RTU formátumú, az ellenőrző összegét (CRC-16) az Ön böngészője számolja.',
  tovabb: 'Ugyanez három géppel, műszakjelentéssel',
  /** Before the link to the offer (its own name). */
  ajanlat: 'Ajánlat ilyen adatokra:',
}
