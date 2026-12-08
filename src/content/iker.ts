// The shape of an English twin (src/content/en/<x>.ts) of a content module: the same keys, tuples and arrays as the Hungarian export, with every string widened to `string` (the Hungarian
// literal types of `as const` data must not force the English words). Numbers and booleans stay exactly as they are: a count or a flag that differs between the two languages is a bug.
// Usage in a twin:  import type * as HU from '../fooldal';  export const JEL: Iker<typeof HU.JEL> = { … }
export type Iker<T> = T extends string
  ? string
  : T extends (...args: never[]) => unknown
    ? T
    : T extends object
      ? { [K in keyof T]: Iker<T[K]> }
      : T
