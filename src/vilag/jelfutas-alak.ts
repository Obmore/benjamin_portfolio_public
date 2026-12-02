// The Jelfutás picture's page outline as data, shared by the world's scene (jelfutas.ts, which draws it as dust in a vertex shader) and the poster that stands in for the scene where the world does not run
// (src/site/fooldal/poszter-rajz.ts, which draws it as SVG). Pure: no GL, no DOM, so the build can import it.

/** The page outline's aspect (height / width). */
export const KERET_ARANY = 0.77

// The page outline: rounded rectangles in the outline's own unit box (x 0..1, y 0..KERET_ARANY). [x, y, w, h, radius, kind (0 outline, 1 mosaic of cells), gain]
export type Alak = readonly [number, number, number, number, number, number, number]
export const ALAKOK: readonly Alak[] = [
  [0, 0, 1, KERET_ARANY, 0.055, 0, 1.0], // the window
  [0.21, 0.026, 0.73, 0.048, 0.024, 0, 0.9], // the address field
  [0.045, 0.032, 0.034, 0.034, 0.017, 0, 1.1], // the three dots
  [0.1, 0.032, 0.034, 0.034, 0.017, 0, 1.1],
  [0.155, 0.032, 0.034, 0.034, 0.017, 0, 1.1],
  [0.05, 0.12, 0.9, 0.3, 0.03, 0, 0.95], // the hero block
  [0.09, 0.17, 0.46, 0.024, 0.012, 0, 1.4], // its two text bars and the button
  [0.09, 0.22, 0.33, 0.024, 0.012, 0, 1.2],
  [0.09, 0.3, 0.17, 0.056, 0.028, 0, 1.3],
  [0.63, 0.16, 0.27, 0.22, 0, 1, 1.0], // the mosaic: the picture of the page as cells
  [0.05, 0.49, 0.28, 0.23, 0.03, 0, 0.95], // three cards
  [0.36, 0.49, 0.28, 0.23, 0.03, 0, 0.95],
  [0.67, 0.49, 0.28, 0.23, 0.03, 0, 0.95],
  [0.085, 0.54, 0.15, 0.02, 0.01, 0, 1.3], // each with a title bar and a text bar
  [0.085, 0.59, 0.1, 0.016, 0.008, 0, 1.1],
  [0.395, 0.54, 0.15, 0.02, 0.01, 0, 1.3],
  [0.395, 0.59, 0.1, 0.016, 0.008, 0, 1.1],
  [0.705, 0.54, 0.15, 0.02, 0.01, 0, 1.3],
  [0.705, 0.59, 0.1, 0.016, 0.008, 0, 1.1],
]

