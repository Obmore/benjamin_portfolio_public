import { JEL } from '@/content/fooldal'
import { KALAND } from '@/content/kaland'
import { Cimmezo } from '../elemek/Cimmezo'
import { Urlap } from '../elemek/Urlap'

/**
 * Contact: the H2, the shared contact end (the address field with its copy key, the reply promise, the two text links) and the four-field form under a summary. In world mode the box is the Kapcsolat stop's label
 * (src/site/vilag-fooldal/cimkek-lap.ts): pinned under the address the world draws, at any width (`data-cimke-alul`); the class and the attribute do nothing on the plain page.
 */
export function Kapcsolat() {
  const K = JEL.kapcsolat
  return (
    <section className="tsec sec-contact" id="kapcsolat" aria-labelledby="h-kapcsolat" data-vilag-megallo="kapcsolat" data-vilag-cim={KALAND.kapcsolat.cim}>
      <div className="in vf-cimke" data-cimke-alul="">
        <h2 className="h2" id="h-kapcsolat">
          {K.cim}
        </h2>
        <Cimmezo szoveg={K} />
        <Urlap />
      </div>
    </section>
  )
}
