import type * as HU from '../lanc'
import type { Iker } from '../iker'

// English twin of ../lanc.ts. DRAFT, waiting for the owner's approval with the Hungarian lines (2026-12-29).

export const LANC: Iker<typeof HU.LANC> = {
  vezetek: 'A simulated message on the wire',
  cim: 'Try it: the way of one reading',
  lead: 'This is how a motor’s temperature gets to the screen. The motor is made up, the computation is real. Move the slider, or click a hole in the tape, and see what reaches the interface.',
  gep: { cim: 'Machine', csuszka: 'Motor temperature', rajzAlt: 'An electric motor from the side; its cooling ribs fill up with the temperature.' },
  adat: {
    cim: 'Data',
    sugo: 'One column is a byte, one hole is a bit.',
    csoport: 'The bits of the message',
    mezok: ['address', 'function', 'length', 'reading', 'check sum'],
    bajt: 'byte',
    bit: 'bit',
    ertek: 'Reading',
    osszeg: 'Check sum',
    szamolt: 'computed',
    kapott: 'received',
  },
  itelet: {
    jo: 'It matches, the value goes on.',
    eldobva: 'It does not match. Dropped, the last good value stays.',
    nincs: 'No check, every message goes through.',
    hamis: 'No check, the damaged message went through too.',
  },
  felulet: {
    cim: 'Interface',
    rendben: 'Normal',
    riasztas: 'Alarm',
    hatar: 'limit',
    grafikonAlt: 'The readings of the last 60 messages with the alarm limit; the time of the alarm is hatched.',
    szamlalok: ['Messages', 'Dropped', 'False values on the screen'],
  },
  kapcsolok: { csoport: 'The switches of the trial', meres: 'Measuring', zavar: 'Noise on the wire', ellenorzes: 'Check sum', be: 'ON', ki: 'OFF' },
  miert: [
    { cim: 'It only reads', szoveg: 'The program reads the machine’s signals and writes nothing back into its control.' },
    { cim: 'A damaged message is not a reading', szoveg: 'A wire can pick up noise. Switch the check sum off to see what would reach the screen without it.' },
    { cim: 'The alarm does not flicker', szoveg: 'It starts above {hatar} °C and ends only below {vissza} °C, so it does not keep switching around the limit.' },
  ],
  alairas: 'The message is in Modbus RTU format, and your browser computes its check sum (CRC-16).',
  tovabb: 'The same with three machines and a shift report',
}
