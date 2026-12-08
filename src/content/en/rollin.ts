import type { RollinStage } from '../../rollin/scene'

// English twin of ../rollin.ts: the text of the Rollin docking scene on the works page.
export const SZOVEG = {
  leiras: 'The drawing shows four docking bays and an electric scooter. The unlock signal, the lock arm and the charge indicator change with the selected step.',
  lepesek: ['Docked', 'Unlock', 'Ride', 'Charge'],
  csoport: 'One rental at the dock',
  allapot: {
    docked: 'The vehicle is docked and the lock is closed. Choose the Unlock step.',
    signal: 'The request reaches the station.',
    open: 'The lock opens.',
    leaving: 'The vehicle leaves the dock.',
    ride: 'The vehicle is on the road and the rental is in progress. The Charge step shows it being returned.',
    return: 'The vehicle is returned to the dock.',
    locking: 'The vehicle is in place and the lock closes.',
    charge: 'The lock is closed, the rental has ended and charging has started.',
  } satisfies Record<RollinStage, string>,
}
