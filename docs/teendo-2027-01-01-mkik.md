# Tárgytalan: a nyilvántartó szerv NAV → MKIK váltása

**Állás 2027-01-02: a váltás elmaradt, a nyilvántartó a NAV.** A 2026. évi III. törvény 1. alcíme nem lépett hatályba (2026. évi LXXXIX. törvény 87. § 2. pont, kihirdetve 2026-12-23: <https://njt.jog.gov.hu/jogszabaly/2026-89-00-00.0>). A kijelölés: 254/2018. (XII. 18.) Korm. rendelet 1. § (1) (<https://njt.jog.gov.hu/jogszabaly/2018-254-20-22>). Az MKIK-s szöveg 2027-01-01 és a javítás élesítése között volt kint. Az alábbi leírás előzmény, ne hajtsd végre.

**Állás 2026-12-22:** a PR elkészült; 2027-01-01-én vagy utána olvasztható be. Az impresszum „Utolsó módosítás” dátuma benne 2027. január 1.

**Forrás (Benjámin ellenőrzése, 2026-11-24):** 2026. évi III. törvény, az Evectv. új 3/A. §-a, hatály 2027-01-01 (<https://njt.jog.gov.hu/jogszabaly/2026-3-00-00>). A nyilvántartási szám (59492319) változatlanságát hivatalos forrás nem mondja ki: **ne írd át, csak ha az MKIK/NAV közleménye megerősíti**.

## Miért nem előre cserélünk
2027-01-01 előtt a NAV a nyilvántartó, tehát az oldalon is az áll. A build statikus és csak `main`-re push-ra épül újra (`deploy.yml`), a repóban nincs dátum szerinti váltás, ezért az átállás egy külön, kis PR, amit **2027-01-01-én vagy utána** kell merge-elni (a merge után a deploy automatikus). Dátumkapu nem érdemes: egy sor, kétszer előforduló szöveg.

## Két repó (2026-12-21 óta)
**Az átállás után (amikor az élő oldal már ebből a repóból épül) csak ennek a repónak a PR-ja kell, és a beolvasztása élesítés.** Addig az élő ev.ottbenjamin.hu oldalt a privát repó építi, ezért ugyanez a csere **két PR**: a privát repóba (ez érinti az élő oldalt, 2027-01-05 előtt élesben kell lennie) és a nyilvános repóba (az előnézet és a későbbi visszajátszás miatt). Mindkettő 2027-01-01-én vagy utána olvasztható be.

## A PR tartalma (4 hely, mind szöveg)
1. `src/content/alapadatok.ts:42`: `NYILVANTARTO` értéke `'Magyar Kereskedelmi és Iparkamara'`, a fölötte lévő kommentet frissíteni (forrás + dátum). A privát repóban ez adja a láblécet (`src/site/fooldal/Lablec.tsx`).
2. `src/content/en/alapadatok.ts:36`: `NYILVANTARTO` angol értéke az MKIK hivatalos angol neve, `'Hungarian Chamber of Commerce and Industry'` (a kamara saját angol megnevezése, mkik.hu/en).
3. `impresszum/index.html:39`: „nyilvántartó: Nemzeti Adó- és Vámhivatal” → „nyilvántartó: Magyar Kereskedelmi és Iparkamara”.
4. `en/imprint/index.html:39`: „kept by the National Tax and Customs Administration” → az MKIK angol neve (lásd a 2. pontot).

A privát repóban az `e2e/fooldal.spec.ts:93` a konstanst olvassa, nem kell módosítani (a nyilvános repóban ez a teszt nincs). Az adatkezelési tájékoztató és az ÁSZF nem említi a nyilvántartót (grep), ezért az `docs/privacy-content.sha256` nem változik.

## Ellenőrzés a PR előtt
- A hivatalos szervnév pontos alakja és az Ekertv. 4. § szerinti kötelező adatkör az MKIK közleményében / a hatályos törvényben.
- A „Kamarai tagság” sor 2026-12-22-én kikerült az impresszumból: a kamarai tagság önkéntes, kérelemre jön létre (1999. évi CXXI. tv. 8. §), a kötelező kamarai nyilvántartás (8/A. §) nem tagság, és kamarát az Ekertv. 4. § g) pontja csak szabályozott szakmánál ír elő.
- `npm run check` zöld (a privát repóban az `e2e/fooldal.spec.ts` is); impresszum kézi átolvasása.
- Nem jogi tanács; kétség esetén könyvelő/kamara.
