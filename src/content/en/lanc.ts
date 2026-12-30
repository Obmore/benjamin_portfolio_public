import type * as HU from '../lanc'
import type { Iker } from '../iker'

// English twin of ../lanc.ts. DRAFT, waiting for the owner's approval with the Hungarian lines (2026-12-29).

export const LANC: Iker<typeof HU.LANC> = {
  vezetek: 'A simulated message on the wire',
  jegyzet: { jo: 'The checksum matches.', hibas: 'The program caught the error, the last good value stays.', ront: 'Send a damaged message', link: 'The whole measurement chain' },
  sor: { huzza: 'Drag it: the motor’s temperature', alt: 'An electric motor, a small box and a laptop joined by cables: the program in the box marked OB checks the message from the sensor on the motor, the laptop shows the value.', lepesek: ['A\u00a0sensor reads,', 'my program checks,', 'the\u00a0browser shows\u00a0it.'] },
  cim: 'Try it: follow one reading',
  lead: 'Noise on a wire can put a false temperature on the screen. Here you can try how the program filters it out. The motor is made up, the computation is real.',
  teendo: 'Move the slider, or click a hole in the tape.',
  gep: { cim: 'Machine', most: 'The motor now', csuszka: 'Set temperature', rajzAlt: 'An electric motor from the side; its cooling ribs fill up with the temperature.' },
  adat: {
    cim: 'Data',
    sugo: 'One column is a byte, one hole is a bit.',
    csoport: 'The bits of the message',
    mezok: ['address', 'function', 'length', 'reading', 'checksum'],
    bajt: 'byte',
    bit: 'bit',
    ertek: 'Reading',
    osszeg: 'Checksum',
    szamolt: 'computed',
    kapott: 'received',
  },
  itelet: {
    jo: 'It matches, the value goes on.',
    eldobva: 'It does not match. Dropped, the last good value stays.',
    nincs: 'No check, the value goes on.',
    hamis: 'No check, the damaged message went through too.',
    idegen: 'Not an answer to this question. Dropped.',
  },
  felulet: {
    cim: 'Interface',
    rendben: 'Normal',
    riasztas: 'Alarm',
    nincsFriss: 'No fresh data',
    friss: 'Fresh value',
    regi: 'Last good value, messages missed: {n}',
    tengely: ['−60 messages', 'now'],
    hatar: 'limit',
    grafikonAlt: 'The readings of the last 60 messages with the alarm limit; the time of the alarm is hatched.',
    szamlalok: ['Messages', 'Dropped', 'False values on the screen'],
  },
  kapcsolok: { csoport: 'The switches of the trial', meres: 'Measuring', zavar: 'Noise on the wire', ellenorzes: 'Checksum', be: 'ON', ki: 'OFF' },
  miert: [
    { cim: 'It only reads', szoveg: 'The program reads the machine’s signals and writes nothing back into its control.' },
    { cim: 'It filters out a damaged message', szoveg: 'In this message every error of up to three bits is caught. Switch the checksum off to see what would reach the screen without it.' },
    { cim: 'The alarm does not flicker', szoveg: 'It starts above {hatar} °C and ends only below {vissza} °C, so it does not keep switching around the limit.' },
  ],
  alairas: 'The message is in Modbus RTU format, and your browser computes its checksum (CRC-16).',
  tovabb: 'The same with three machines and a shift report',
  ajanlat: 'The offer for data like this:',
}
