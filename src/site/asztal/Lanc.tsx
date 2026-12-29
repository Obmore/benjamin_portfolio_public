import type { ReactNode } from 'react'
import { LANC } from '@/content/lanc'
import { NYELV } from '@/content/nyelv'
import { BORDA, HATAR, MAX, MIN, RAJZ, VISSZA, bit, bordak, gorbe, hex, kezdet, olvas, uzenet, y } from '../lanc-mag'

// The measurement chain: the engineering page's three words on the plotter's sheet (machine, data, interface) as a working model. The page is complete without script: the first picture is computed here
// at build time by the same functions that run it in the browser (src/site/lanc-mag.ts), only the slider, the switches and the holes need src/site/lanc-futtat.ts (lanc.css hides the controls without script).
// The words are drafts (src/content/lanc.ts). The script gets every sentence it may have to write in `data-szoveg`, so it has no language of its own.

const szam = (n: number) => n.toFixed(1).replace('.', NYELV === 'hu' ? ',' : '.')
const kitolt = (s: string) => s.replace('{hatar}', String(HATAR)).replace('{vissza}', String(VISSZA))

/** The tape's rows from the top: tracks 8 to 4, the small feed holes (null), tracks 3 to 1, as on a real eight-track punched tape. */
const SAVOK = [7, 6, 5, 4, 3, null, 2, 1, 0] as const
/** Each field's place under its bytes: first column, width. */
const MEZO_HELY = ['1 / span 1', '2 / span 1', '3 / span 1', '4 / span 2', '6 / span 2'] as const

function Allomas({ n, cim, nev, children }: { n: number; cim: string; nev: string; children: ReactNode }) {
  return (
    <div className={`lanc-all lanc-${nev}`}>
      <h3 className="lanc-fej">
        <svg className="reszlet-ballon" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
          <circle cx="15" cy="15" r="13" />
          <text x="15" y="16">
            {n}
          </text>
        </svg>
        <span>{cim}</span>
        <i className="lanc-kabel" aria-hidden="true">
          <b />
        </i>
      </h3>
      {children}
    </div>
  )
}

/** An electric motor from the side, its ribs a level gauge of the temperature; the tick at the eighth rib is the alarm's limit. */
function Motor({ fok }: { fok: number }) {
  const tele = bordak(fok)
  const [bx, by, bw, bh] = [96, 62, 188, 9]
  const teteje = (i: number) => by + (BORDA - 1 - i) * bh
  const hatar = teteje(7)
  return (
    <svg className="lanc-motor" viewBox="40 8 328 184" role="img" aria-label={LANC.gep.rajzAlt}>
      {/* the terminal box and its gland, the lifting eye, the feet, the ground */}
      <path className="r-el" d="M150 58V30h64v28M156 30v-6h52v6M214 40h10v10h-10M246 58v-6a8 8 0 1 1 16 0v6" />
      <path className="r-el" d="M112 172v14h40v-14M228 172v14h40v-14" />
      <g className="r-kozep">
        <line x1="30" y1="116" x2="372" y2="116" />
      </g>
      <path className="r-hajszal" d="M84 186.5H300" />
      {/* the fan cowl with its slots, the end shield, the shaft with its key */}
      <path className="r-kontur" d="M92 58H62q-16 0-16 16v84q0 16 16 16h30z" />
      <path className="r-hajszal" d="M58 78v76M66 72v88M74 70v92M82 70v92" />
      <path className="r-kontur" d="M288 58h10q12 4 14 26v64q-2 22-14 26h-10zM312 98h10v36h-10zM322 104h40v24h-40z" />
      <path className="r-hajszal" d="M332 112h22v5h-22z" />
      <path className="r-kontur" d="M92 58h196v116H92z" />
      <g className="lanc-bordak">
        {Array.from({ length: BORDA }, (_, i) => (
          <rect key={i} x={bx} y={teteje(i) + 1.5} width={bw} height={bh - 3} data-tele={i < tele ? '' : undefined} />
        ))}
      </g>
      <path className="lanc-hatarjel" d={`M88 ${hatar}h204`} />
      {/* the probe on the end shield */}
      <path className="lanc-szonda" d="M300 66V8" />
      <circle className="lanc-szonda-fej" cx="300" cy="70" r="5" />
    </svg>
  )
}

function Szalag({ b }: { b: readonly number[] }) {
  const A = LANC.adat
  return (
    <div className="lanc-szalag">
      <div className="lanc-lyukak" role="group" aria-label={A.csoport}>
        {SAVOK.map((sav) =>
          sav === null ? (
            <span key="tovabbito" className="lanc-tovabbito" aria-hidden="true" />
          ) : (
            b.map((bajt, i) => (
              <button
                key={`${sav}-${i}`}
                type="button"
                className="lanc-lyuk"
                data-b={i}
                data-n={sav}
                aria-pressed={bit(bajt, sav)}
                aria-label={NYELV === 'hu' ? `${i + 1}. ${A.bajt}, ${sav + 1}. ${A.bit}` : `${A.bajt} ${i + 1}, ${A.bit} ${sav + 1}`}
                tabIndex={sav === 7 && i === 0 ? 0 : -1}
              />
            ))
          ),
        )}
      </div>
      <div className="lanc-kodok">
        {b.map((bajt, i) => (
          <code key={i}>{hex(bajt)}</code>
        ))}
      </div>
      <div className="lanc-mezok">
        {A.mezok.map((m, i) => (
          <span key={m} style={{ gridColumn: MEZO_HELY[i] }}>
            {m}
          </span>
        ))}
      </div>
    </div>
  )
}

/** One switch of the trial: the site's schematic switch, closed (the lever lies) when it is on. */
function Kapcs({ nev, kulcs, be }: { nev: string; kulcs: string; be: boolean }) {
  const K = LANC.kapcsolok
  return (
    <button type="button" className="lanc-kapcs" data-kapcs={kulcs} aria-pressed={be}>
      <svg className="kapcsolo" width="46" height="18" viewBox="0 0 46 18" aria-hidden="true" focusable="false">
        <line className="kapcsolo-vezetek" x1="0" y1="12" x2="11.6" y2="12" />
        <circle className="kapcsolo-pont" cx="14" cy="12" r="2.4" />
        <line className="kapcsolo-karo" x1="16.4" y1="12" x2="30.6" y2="12" />
        <circle className="kapcsolo-pont" cx="33" cy="12" r="2.4" />
        <line className="kapcsolo-vezetek" x1="35.4" y1="12" x2="46" y2="12" />
      </svg>
      <span>{nev}</span>
      <code className="lanc-be" aria-hidden="true" data-kod={K.be} />
      <code className="lanc-ki" aria-hidden="true" data-kod={K.ki} />
    </button>
  )
}

export function Lanc({ fej, demo, ajanlat }: { fej: ReactNode; demo?: string | undefined; ajanlat: { id: string; cim: string } }) {
  const { a, fok } = kezdet()
  const b = uzenet(fok)
  const o = olvas(b)
  const g = gorbe(a.minta)
  const A = LANC.adat
  const F = LANC.felulet
  const K = LANC.kapcsolok
  const szazalek = (f: number) => ({ top: `${(y(f) / RAJZ.m) * 100}%` })
  return (
    <section className="lanc" id="lanc" aria-labelledby="lanc-cim" data-lanc="" data-szoveg={JSON.stringify({ ...LANC.itelet, rendben: F.rendben, riasztas: F.riasztas, nincsFriss: F.nincsFriss, friss: F.friss, regi: F.regi })}>
      {fej}
      <p className="lanc-lead">
        {LANC.lead} <span className="lanc-teendo">{LANC.teendo}</span>
      </p>
      <div className="lanc-lap">
        {/* under 1000 px the interface stands screens below the slider: this line stays at the top while the chain is on the screen (the same reading, so not for a screen reader) */}
        <p className="lanc-ragado" aria-hidden="true">
          <b data-most="">{`${szam(a.minta.at(-1)!.fok)} °C`}</b> <span className="lanc-allapot">{F.rendben}</span>
        </p>
        <Allomas n={1} cim={LANC.gep.cim} nev="gep">
          <div className="lanc-motor-hely">
            <Motor fok={fok} />
          </div>
          <div className="lanc-csuszka">
            <span className="lanc-motor-most">{LANC.gep.most}</span>
            <b className="lanc-szam" data-gep="">{`${szam(fok)} °C`}</b>
            <label htmlFor="lanc-fok">{LANC.gep.csuszka}</label>
            <output htmlFor="lanc-fok" data-cel="">{`${Math.round(fok)} °C`}</output>
            <input id="lanc-fok" type="range" min={MIN} max={MAX} step="1" defaultValue={Math.round(fok)} style={{ '--hol': `${((Math.round(fok) - MIN) / (MAX - MIN)) * 100}%` } as React.CSSProperties} />
            <p className="lanc-leptek" aria-hidden="true">
              <span>{MIN}</span>
              <span>
                {HATAR} {F.hatar}
              </span>
              <span>{MAX}</span>
            </p>
          </div>
        </Allomas>
        <Allomas n={2} cim={A.cim} nev="adat">
          <p className="lanc-sugo">{A.sugo}</p>
          <Szalag b={b} />
          <dl className="lanc-olvaso">
            <div>
              <dt>{A.ertek}</dt>
              <dd>
                <code data-ertek="">{`0x${hex(b[3]!)}${hex(b[4]!)} = ${o.nyers} → ${szam(o.fok)} °C`}</code>
              </dd>
            </div>
            <div>
              <dt>{A.osszeg}</dt>
              <dd>
                {A.szamolt} <code data-szamolt="">{o.szamolt.map(hex).join(' ')}</code>, {A.kapott} <code data-kapott="">{o.kapott.map(hex).join(' ')}</code>
              </dd>
            </div>
          </dl>
          <p className="lanc-itelet" data-itelet="jo">
            {LANC.itelet.jo}
          </p>
        </Allomas>
        {/* after the tape: on a phone the switches stand by what they change; from 1000 px they are the sheet's bottom row (lanc.css) */}
        <div className="lanc-kapcsolok" role="group" aria-label={K.csoport}>
          <Kapcs nev={K.meres} kulcs="meres" be={false} />
          <Kapcs nev={K.zavar} kulcs="zavar" be={false} />
          <Kapcs nev={K.ellenorzes} kulcs="ellenorzes" be />
        </div>
        <Allomas n={3} cim={F.cim} nev="felulet">
          <div className="lanc-kijelzo" data-riaszt={a.minta.at(-1)!.riaszt ? '' : undefined}>
            <p className="lanc-most">
              <b className="lanc-szam" data-most="">{`${szam(a.minta.at(-1)!.fok)} °C`}</b>
              <span className="lanc-allapot">{F.rendben}</span>
              <span className="lanc-kor" data-kor="">
                {F.friss}
              </span>
            </p>
            <div className="lanc-grafikon">
              <svg viewBox={`0 0 ${RAJZ.sz} ${RAJZ.m}`} preserveAspectRatio="none" role="img" aria-label={F.grafikonAlt}>
                <defs>
                  <pattern id="lanc-sraff" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <path d="M0 0V7" />
                  </pattern>
                </defs>
                <path className="lanc-riasztas" d={g.riasztas} />
                <path className="lanc-racs" d={[30, 50, 90].map((f) => `M0 ${y(f)}H${RAJZ.sz}`).join('')} />
                <path className="lanc-hatarvonal" d={`M0 ${y(HATAR)}H${RAJZ.sz}`} />
                <path className="lanc-gorbe" d={g.vonal} />
                <path className="lanc-tartott" d={g.tartott} />
                <path className="lanc-eldobott" d={g.eldobott} />
              </svg>
              {[30, 50, 90].map((f) => (
                <span key={f} className="lanc-beosztas" style={szazalek(f)} aria-hidden="true">
                  {f}
                </span>
              ))}
              <span className="lanc-beosztas lanc-hatar" style={szazalek(HATAR)} aria-hidden="true">
                {HATAR} {F.hatar}
              </span>
            </div>
            <p className="lanc-tengely" aria-hidden="true">
              <span>{F.tengely[0]}</span>
              <span>{F.tengely[1]}</span>
            </p>
          </div>
          <dl className="lanc-szamlalok">
            {F.szamlalok.map((s, i) => (
              <div key={s}>
                <dt>{s}</dt>
                <dd data-szamlalo={i}>0</dd>
              </div>
            ))}
          </dl>
        </Allomas>
        <p className="lanc-hallhato" role="status" />
      </div>
      <dl className="lanc-miert">
        {LANC.miert.map((m) => (
          <div key={m.cim}>
            <dt>{m.cim}</dt>
            <dd>{kitolt(m.szoveg)}</dd>
          </div>
        ))}
      </dl>
      <p className="lanc-alairas">
        {LANC.alairas}{' '}
        {demo && (
          <a className="hiv" href={demo} data-esemeny="demo">
            {LANC.tovabb}
          </a>
        )}
        <br />
        {LANC.ajanlat}{' '}
        <a className="hiv" href={`#${ajanlat.id}`} data-ugras="">
          {ajanlat.cim}
        </a>
      </p>
    </section>
  )
}
