// The arithmetic of the home page's drawing: used by the static picture (src/site/asztal/sor.ts) and by the module that makes it work (src/site/sor-futtat.ts).
import { MAX, MIN } from './lanc-mag.ts'

/** How many of the machine's ribs are full. */
export const bordaDb = (fok: number, db: number): number => Math.max(1, Math.min(db, 1 + Math.floor((fok - MIN) / ((MAX - MIN) / db))))
