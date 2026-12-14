/// <reference types="vite/client" />

// The new site's pages (src/site/asztal/): each page entry bundles the analytics on its own (a query of its own), so that no chunk is shared between the pages.
declare module '*?worker&url&asztal' {
  const src: string
  export default src
}
declare module '*?worker&url&weboldal' {
  const src: string
  export default src
}
declare module '*?worker&url&mernoki' {
  const src: string
  export default src
}
declare module '*?worker&url&egyedi' {
  const src: string
  export default src
}
declare module '*?worker&url&kapcsolat' {
  const src: string
  export default src
}

// /cra-elozures/ (src/site/cra-elozures.ts): its own bundle of each standalone script (the legal pages' script, the analytics), so that no chunk is shared with another page.
declare module '*?worker&url&cra' {
  const src: string
  export default src
}

// The 3D workbench's module URL (vite.config.ts, `vilagUrl()`): /vilag/vilag-<hash>.js in a build, the source file on the dev server.
declare module 'virtual:vilag-url' {
  const src: string
  export default src
}

// The live build (ELES_BUILD=1) as a constant of the build (vite.config.ts, `define`, in the build and in the embedded render server); src/site/utvonal.ts reads it.
declare const __ELES__: boolean | undefined
