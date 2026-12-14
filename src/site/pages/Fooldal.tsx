import { Asztal } from '../asztal/Asztal'
import { utvonal } from '../utvonal'

// The home page: the night workbench (concept "B · Műhelyasztal", owner's approval 2026-12-14; DESIGN.md). The old home page (the six stops of the world, the stack, the works,
// the partners and the contact end) is replaced as a whole.
export function Fooldal() {
  return <Asztal lap={utvonal('fooldal')} />
}
