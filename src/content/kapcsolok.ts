// Build switches of the content. `__VILAG_PALYAZAT__` is defined by vite.config.ts from `palyazatBuild()`
// (scripts/lib/helyorzo-kapu.mjs); every other module reads the exports here, never the constant. Where nothing
// defines it (Node tests import modules without Vite), the chapter is in.

// Declared here as well as in src/vite-env.d.ts because the e2e type check (tsconfig.e2e.json) reaches this module through imports but does not include src/vite-env.d.ts.
declare const __VILAG_PALYAZAT__: boolean | undefined

/** Whether this build includes the Pályázat chapter of the world (its stop, panel, scene, captions and twin); preview only until the owner confirms the chapter. */
export const PALYAZAT_BE: boolean = typeof __VILAG_PALYAZAT__ === 'undefined' ? true : __VILAG_PALYAZAT__
