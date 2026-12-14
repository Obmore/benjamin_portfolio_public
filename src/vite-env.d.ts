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

// /cra-elozures/ (src/site/cra-elozures.ts): its own bundle of each standalone script (the theme key, the analytics), so that no chunk is shared with another page.
declare module '*?worker&url&cra' {
  const src: string
  export default src
}

// /munkaim/ (src/site/munkaim.ts): its own bundle of each standalone script (the theme key, the contact end, the analytics), so that no chunk is shared with another page.
declare module '*?worker&url&munk' {
  const src: string
  export default src
}

// The URL of the adventure world's self-contained module (vite.config.ts `vilagUrl()`, src/site/vilag-fooldal/modul-betolt.ts).
declare module 'virtual:vilag-url' {
  const url: string
  export default url
}

interface Window {
  __vilagProba?: import('./vilag/tipusok.ts').Proba
  __vilagFooldal?: import('./site/vilag-fooldal/vilag-fooldal.ts').VilagFooldal
  /** The subpages' live world controller (src/site/vilag-aloldal/vilag-aloldal.ts): set only when a test opts in through __vilagProba. */
  __vilagAloldal?: import('./site/vilag-aloldal/vilag-aloldal.ts').VilagAloldal
  /** The WebGL verdict of the head script's quick gate (index.html), set only when it made its throwaway context; main.ts reuses it instead of making a second one. */
  __vilagFejKapu?: boolean
  /**
   * The CI hook of the plain home page's life (main.ts `eloKer`): the page never sets it. Automated browsers get no life (self-playing first screen, reading head, reveals) unless a test
   * opts in with it; `kezdet` and `kozt` shorten the first screen's self-play (ms before the first change, ms between changes).
   */
  __eloProba?: { kezdet?: number; kozt?: number }
}

interface Navigator {
  /** Approximate device memory in GB (Chromium only: 0.25 to 8); undefined elsewhere. The world's gate reads it for touch devices (src/vilag/kapu.ts erintoGyenge). */
  readonly deviceMemory?: number
}

// The live build (ELES_BUILD=1) as a constant of the build (vite.config.ts, `define`, in the build and in the embedded render server); src/site/utvonal.ts reads it.
declare const __ELES__: boolean | undefined
