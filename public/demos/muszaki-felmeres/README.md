# Műszaki felmérés – minta eredménylap

[Megnyitás](https://ev.ottbenjamin.hu/demos/muszaki-felmeres/)

A fizetős Műszaki felmérés átadott eredménylapja egy kitalált cég („Minta Alkatrész Kft.”) kitalált feladatán. Azt mutatja meg, mit kap a megrendelő a felmérés díjáért. Fejlesztő: Ott Benjámin.

- A felépítése a belső eredménylap-sablont követi: összefoglaló, kilenc számozott pont, következő lépés. Ha a sablon változik, ez az oldal is.
- A feltételek (egy javítási kör 8 munkanapon belül, beszámítás 60 napig) az ÁSZF 3. pontjából valók (`aszf/index.html`, `#muszaki-felmeres`): együtt módosítandók.
- A felmérés díja nem szerepel rajta: összeg csak a `src/data/pricing.ts`-ből kerülhet az oldalra, ez a fájl pedig változatlanul másolódik a buildbe.
- Szkript nincs benne. A betűket a `../kezikonyv/fonts/` mappából tölti.
