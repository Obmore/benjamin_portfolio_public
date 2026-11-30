/// <reference types="vite/client" />

// The shared layer's copy of the "Rétegek" script URL (src/site/keret.ts): a different query keeps the URL module out of a chunk shared with main.ts.
declare module '*?worker&url&keret' {
  const src: string
  export default src
}

// /megrendeles/ (src/site/megrendeles.ts): its own bundle of each standalone script (the theme key, the contact end, the analytics), so that no chunk is shared with main.ts or the legal pages.
declare module '*?worker&url&megr' {
  const src: string
  export default src
}

// /munkaim/ (src/site/munkaim.ts): its own bundle of each standalone script (the theme key, the contact end, the analytics), so that no chunk is shared with another page.
declare module '*?worker&url&munk' {
  const src: string
  export default src
}

// The year of the build, defined by the build of the adventure world (vite.config.ts `vilag()`, scripts/vilag-attekintes.mjs): chapter 3's axis runs to it. Undefined elsewhere (the world then reads the clock).
declare const __EPITES_EV__: number | undefined

// Whether the build includes the Pályázat chapter, defined by vite.config.ts from palyazatBuild(); read only by src/content/kapcsolok.ts.
declare const __VILAG_PALYAZAT__: boolean | undefined

// The URL of the adventure world's self-contained module (vite.config.ts `vilagUrl()`, src/site/vilag-fooldal/vilag-fooldal.ts).
declare module 'virtual:vilag-url' {
  const url: string
  export default url
}

interface Window {
  __vilagProba?: import('./vilag/tipusok.ts').Proba
  __vilagFooldal?: import('./site/vilag-fooldal/vilag-fooldal.ts').VilagFooldal
  /** The WebGL verdict of the head script's quick gate (index.html), set only when it made its throwaway context; main.ts reuses it instead of making a second one. */
  __vilagFejKapu?: boolean
}
