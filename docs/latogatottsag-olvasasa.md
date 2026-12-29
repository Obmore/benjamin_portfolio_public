# Hol esnek ki a látogatók: leolvasás az Umamiban

A mérés az Umami Cloudban fut (`src/site/meres.ts`, `README.md`, „Analytics”). Csak az élő címen küld, süti nélkül, és semmit nem küld, ha a böngésző Do Not Track vagy Global Privacy Control jelzést ad.

## Mit mér

Oldalmegnyitásonként és szakaszonként egy eseményt, amikor a látogató **eljut** a szakaszig: a szakasz teteje az ablak felső 60%-ába ér (az utolsó szakasznál: az alja látszik). Aki egy szakaszra ugrik, annál a fölötte lévők is számítanak, ezért a számok lefelé haladva csak csökkenhetnek. Két egymás utáni szám különbsége a kiesés. Nagy képernyőn egy rövid oldalvég egyszerre elfér: aki a `/weboldal/#egyedi` linkkel érkezik, annál akár a `vege` is számíthat görgetés nélkül.

| Oldal | Lépések sorrendben (az Umami eseménynevei) |
| --- | --- |
| `/weboldal/` | oldalmegnyitás, `weboldal/munkak`, `weboldal/bemutatkozo`, `weboldal/termekleiras`, `weboldal/egyedi`, `weboldal/uzemeltetes`, `weboldal/vege` |
| `/mernoki/` | oldalmegnyitás, `mernoki/munkak`, `mernoki/gepkonyv`, `mernoki/lapszabaszat`, `mernoki/rendelolap`, `mernoki/adatok`, `mernoki/automatizalas`, `mernoki/cra`, `mernoki/vege` |
| `/cra-elozures/` | oldalmegnyitás, `cra/kinek`, `cra/mit-kap`, `cra/mit-nem`, `cra/folyamat`, `cra/ido-es-ar`, `cra/minta`, `cra/kapcsolat` |
| `/en/website/`, `/en/engineering/` | ugyanez `en/` előtaggal (`en/weboldal/munkak`); az angol mérnöki oldalon nincs `cra` |
| `/`, `/kapcsolat/` | nincs szakasz, mert gépen egy képernyő az egész; itt az a kérdés, hogy továbblépett-e, illetve kattintott-e (`email`) |

A gombok eseményei változatlanok: `fo-gomb` (egy csomag ajánlatkérő gombja), `email` (a többi levélgomb, a cím, és 2026-12-24 óta a „Cím másolása” gomb, tehát aki előbb a gombra, majd a másolásra kattint, két eseményt ad), `demo`.

## Hol olvasható le

Umami Cloud → Websites → a honlap. Jobb felül állíts legalább 90 napot.

1. **Gyors kép:** Events. A lista darabszám szerint rendez, így egy oldal szakaszai nagyjából az oldal sorrendjében jönnek (azonos számnál a sorrend véletlen). A Filter → Path szűrővel egy oldalra szűkíthető.
2. **Tölcsér, látogatónként:** Behavior → Funnels → új tölcsér. Első lépés: Path = `/weboldal/`; a többi: Event = a táblázat nevei sorban. Az ablak (Window) legyen 60 perc, a szigorú sorrend (strict) maradjon kikapcsolva. Az Umami minden lépésnél kiírja, hányan maradtak és hányan estek ki. Egy tölcsér legfeljebb 8 lépés: a mérnöki oldalnál a `mernoki/munkak` lépést hagyd ki.
3. **Oldalak között:** Overview → Pages → Exit page (melyik oldalról mentek el), és Behavior → Journeys (melyik oldalról melyikre). A Journeys nézetben a „Views” gombot válaszd, különben a szakaszok is lépésnek számítanak.

Az egész út tölcsére: Path `/` → Path `/weboldal/` → Event `weboldal/bemutatkozo` → Event `fo-gomb`.

## Mire figyelj

- „Eljutott” nem azt jelenti, hogy elolvasta. Aki gyorsan a lap aljára görget, az is a végéig jut.
- Az Umami nem számítja visszafordulónak (Bounce rate) azt a látogatást, amelyben esemény van. A szakaszmérés élesítésétől a visszafordulási arány ezért lejjebb megy, és a látogatás hossza (Visit duration) nő: a korábbi értékekkel egyik sem hasonlítható össze.
- A saját látogatásaidat zárd ki minden böngésződben: nyisd meg az élő oldalt, és a fejlesztői konzolba írd be: `localStorage.setItem('umami.disabled', 1)`. Kis forgalomnál enélkül főleg magadat méred.
- A robotok egy része valódi böngészőnek látszik. Ha gyanús külföldi látogatások jönnek, szűrj országra: Filter → Country = Hungary.
- A címek `#` utáni részét az Umami a szakaszmérés élesítésétől nem kapja meg, így a `/weboldal/#egyedi` is `/weboldal/`. A korábbi, `#`-es sorok külön maradnak.
- Egy szakasz átnevezése (`data-szakasz`) új számlálót indít. Új vagy átrendezett szakasznál ezt a táblázatot és az `e2e/meres.spec.ts` listáját is írd át.

## Mennyi adat mire elég

Havi néhány tucat látogató több oldal között oszlik meg, egy hosszú oldalra ebből becslés szerint 10–20 megnyitás jut.

- **Elég:** nagy, egyértelmű törés észrevételére (például 20-ból 15 el sem jut az első csomagig), és arra, hogy melyik szakaszig nem jut el szinte senki. Ehhez is gyűjts oldalanként legalább 30 megnyitást, ami hónapokig tart.
- **Nem elég:** két változat összehasonlítására, néhány százalékos különbségre, eszköz vagy forrás szerinti bontásra, heti változásra. 20 megnyitásnál az 50%-os arány valódi értéke nagyjából 30 és 70% között bárhol lehet (95%-os Wilson-intervallum), 100-nál 40 és 60% között.

Az Umami ingyenes csomagja havi 100 000 eseményt enged, az adatot 6 hónapig tartja meg (<https://umami.is/pricing>, 2026-12-23). Egy végigolvasott oldal legfeljebb 9 esemény, így száz ilyen megnyitás is a keret 1%-a alatt marad.
