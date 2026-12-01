// The works station of the world ("A munkák a világban", owner decision 2026-12-01): each work's own detail picture as a grid of block means, the same measurement as the Honlap picture
// (src/content/mintak.ts `blokkAtlag`: linear-light means of the decoded pixels, sRGB encoded to a byte). The pictures are the ones the site already serves (src/content/munkak.ts `teny(id).kep`);
// this grid adds no content to them. The generated region is written by scripts/mintak-epit.mjs, scripts/munka-mintak.test.mjs pins each file by its hash and keeps the order equal to the home
// page's controller, and e2e/mintak.spec.ts recomputes the means from the pixels a browser decodes. A number nobody can recompute does not belong here.
import type { MunkaId } from './munkak.ts'

interface MunkaKepAdat {
  id: MunkaId
  /** The served file, from the repository root. */
  fajl: string
  sha256: string
  szelesseg: number
  magassag: number
  oszlop: number
  /** One base64 string per grid row, `oszlop` RGB byte triples each. */
  sorok: readonly string[]
}

// <generated:munkak>
const MUNKA_KEP_ADAT: readonly MunkaKepAdat[] = [
  {
    id: 'kezikonyv',
    fajl: 'public/work/demo-kezikonyv-1200.webp',
    sha256: 'e8b413fc0226b3508c7e86c21e7ace47cb1303d84e43292dd89acc41eceaeb90',
    szelesseg: 1200,
    magassag: 750,
    oszlop: 32,
    sorok: [
      '7e/uyc7N6uvr7Ozs6Ojo7O3t9/f3////////////////////////////////////////////////////////////////////////8vPz8fLy9PX17/Dw8vPy8fLy/f39',
      '6+3r5efl7vDu7vDv7vDu7vDu7vDu7vDu7vDv7vDu7vDu7vDu7vDu7vDu7vDu7vDu7vDu7vDv7vDu7vDu7vDu7vDu7vDu7vDu7vDu7O7s7O7s7O7s7O7s7O7s7O7s7u/u',
      '8fLv+fn4+Pj4+fn5+Pj4+Pj3+fr5+vr5+fn4+vr5+Pj3+fn4+fn4+vr5+vr5+vr5+vr5+vr5+vr5+vr5+vr5+vr5+vr5+vr5+vr5+vr59vb2+fr5+fr5+fr5+fr58fLw',
      '8vLw4uPjzs/P6enpysvLz9HR3N3d1NbVycvLxcfGzc/O1NbWysvL4eLi////////////////////////////////////////////////+vr67/Dww8XFx8nI5OTk8vPw',
      '8vLw9fb27/Dv8PHx7/Dw+Pj4////////////+fr6/v7+////////////////////////////////////////////////////////////+vr67/DvsbSztri43t/f8vLx',
      '8PHv9vb29PX1+Pj4+fn5+fn5+fn5+Pj48/T09/f3+fn5+fn5+fn5+fn59vb29/f3+vr6+vr6+vr6+vr6+fn59PT0+Pj4+fn5+fn5+fn59fX17u/vur28zM7N5ufn8vLx',
      '8fLw7e7u4eLi7O3t8PHx/////////f397Ozs+vr6/////////////v7+8PHx7+/v8vPz9PX0/v7+/////v7+5OXl9fX1+Pj4////////+vr6/P398/Pz9fb2+fr68vLx',
      '7vDt4+nm6e3q6Ozp6Ozp6Ozp5+zp6e7r6Ozp6O3q6O3q6e7r6O3q6Ozp6O3q7PHu7PHu7PHu7PHu7PHu7PHu7PHu7PHu7PHu7PHu7PHu6+/s7PHu7PHu7PHu7PHu7vDt',
      '7vDt3eTf4ufj3uTg3+Tg4OXh4OXh4OXh3OLd3+Tg4OXh4ujk3eLe4Obh3+Tg5uzo5+3o5+3o5+3o5+3o5+3o5+3o5+3o5+3o5+3o5+3o5+3o5+3o5+3o5+3o5+3o7vDt',
      '3eHdf46IhZSOhJONfo6HgpGLhJONgJCJpq+q8vTz6u3s6evq5+no7vHv6Ovq6+3s6Ovq5uno8PLw8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx',
      '6evnv8TAv8TAv8TAv8TAv8TAv8TAv8TA0NTQ9PX09Pb09Pb09Pb08/Ty8vTx9Pb09PX09Pb08/Ty9PTx9PTx9PTx9PTx9PTx9PTx9PTx9PTx9PTx9PTx9PTx8/Tx8/Tx',
      '7/Dt5ebk5+nm5Obj5ufk8PHu8/Tx8/Tx8/Tx9fXz6+zr7O3s7u/v8PHx8PHx8fLx8vPz7/Dw8/Pz8PHw8fLy8PHx7/Dv8fHx7/Dv7/Dv8vPy+fn5/Pz8+vr68/Tx8/Tx',
      '8vPx8vPy7e7t7+/u9/f39PT08/Py8/Tz8/Tx9fbz8fLx7+/v+fn5/f39/f39/f38/f39/f39/f38/f38/f38/f38/f39/f39/f39/f39/f39/f39/f39+/v68/Tx8/Tx',
      '8vPx9fb09fXz9fbz9fb08/Tx8/Ty8/Ty8/Tx8vPw8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8PHu8/Tx8/Tx',
      '8/Tx8vPw8/Tx8vTx8vPw8/Tx8/Tx8/Tx8/Tx7/Dt3+He3d/c3uDd3+Dd2drY3N7b293a8fLv8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx',
      '8vPw6uzp5OXi4uTh4+Xh6+3q8/Tx8/Tx8/Tx8/Px9PXz8/Ty9PTy7/Du9PTy9PTy9PTy9vb09vb09vb09vb09vb09vf09vb09vb09vb09vb09vb09vb09fbz8/Tx8/Tx',
      '8vPw6+3q4uPh6evo6uvp8vPw8/Tx8/Tx8/Tx9fb04uPj4uPj5+no6Onp7u/v9fX18vLy9PX08fPy8/T08fLy8fLy8vPz8/T09fX18fLy9PX1+/v7/////f398/Tx8/Tx',
      '8vPw6+3q4ePg5ufk8PHu8/Tx8/Tx8/Tx8/Tx9PXy9PXz9vb19vf19fb09/f2+Pj3+Pj3+Pj3+Pj3+Pj3+Pj3+Pj3+Pj3+Pj3+Pj3+Pj3+Pj3+Pj3+Pj39/f18/Tx8/Tx',
      '8vPw7O7r5ufk5efk7/Dt8/Tx8/Tx8/Tx8/Tx8PHu8fLv4OHe3+Dd4OHe4uPg4+Xi4eLf3+Dd8fLv8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx8/Tx',
      '8vPw7e7r5+jl5+jl8/Tx8/Tx8/Tx8/Tx8/Tx7e7r6Onm5+jl5+jl5efk5ujl4+Ti5+jl6Onm6Onn5efk5+jl5+jl5+jl5+jl5ufk6ero5ebj6ern6Onm7e/s8/Tx8/Tx',
    ],
  },
  {
    id: 'lapszabaszat',
    fajl: 'public/work/demo-lapszabaszat-1200.webp',
    sha256: 'd4f7ec397a557984a0e6204f813231340cfb9bbae140ada9d5ac5609ff58a3fb',
    szelesseg: 1200,
    magassag: 750,
    oszlop: 32,
    sorok: [
      '+Pj47e7u+Pn59vb2+fn5////////////////////////////////////////////////////////////////////////////////////9vb29fb29/f3+Pj49vb2/Pz8',
      '8vPz7/Hx8vPz7vDv7/Hw9PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX18vTz8vPz8vPz8vTz8vPz8/X0',
      '9PT09vb29vb29PT09PT09PT09vb29vb29vb29PT07+/v9vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb2',
      '7u/v2NnZ3t/f2NnY2tvb2dra4uPj1tjX3N3d2NnZ29zc2NrZ9vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb27vHv2eLd2uPe2eLd7vHv',
      '8vLy6+zs6+3s7O7t6+zr7O3s7O7t6+zr7O3t6uzr6+zs6+3s6uzr6+zr6Orp9fb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb28/T08fLx8PLx8PLx9PT0',
      '9vbz7evj7uzk7+3k8e7m8e/m8e7m8O7l8O7m8O3l7+3k8e7m8O7m8O7m7+3l8e/m8O7m9PLq+ffv+ffv+ffv+ffv+ffv+ffv+ffv+ffv+ffv+ffv+ffv+ffv+ffv9vbz',
      '9vb09vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vbz9vXz9vbz9vbz9vbz9vbz8fHu7e7q7e7q7e7q7e7q7e7q7e7q7e7q8/Px',
      '+Pj48fHx8PDw7e3t8fLy8PDw/f39/////////////////////////////////////////////////////////////Pz8+/v79PT09vb2////////////////////+Pj4',
      '+Pj4/f39+/v7/Pz8/Pz8+vr6/f39/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7++/v7+/v76enp6+zs7Ozs7O3s9PX16+vr////+Pj4',
      '+Pj48vPz7/Dw7e7u+fn5/f39/f39/f39/f39/f39/f39/Pz87e7u7/Dw8fLy9/j4/f39/f39/f39/f39/f39/f39+/v7+/v7/f39////////////////////////+Pj4',
      '+Pj48/T07e7u7e7u8fHx/f39/f39/f39/f39/f39/f39+vv78fHx7e7t7O3t8fLy/f39/f39/f39/f39/f39/f39+fr6+/v76+vr9PX08/Tz/P38////////////+Pj4',
      '+Pj48/Tz7+/v8fLy/////////////////////////////////////////////////////////////////////////Pz8+/v79/f39/f39/f3////////+fr6+Pj4+Pj4',
      '+Pj48/T07/Dv8/T08PHw7u/u7e3t+fn5/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39+vr6+/v7+Pj4+fn5+fn5/v7+/v7++fn5+vr6+Pj4',
      '+Pj4+Pn59vf39PX19/j49vb2+vv7/f39/f39/f39/f39/Pz89fX19vb29/f39vf3+Pn5/f39/f39/f39/f39/f39+/v7+/v79vb29PX08/Tz+fn5/v7++fr69fX1+Pj4',
      '+Pj48vPz7O3t7e3t7/Dw7+/v+vr6/f39/f39/f39/f39+/v77e7u7u/v7u/v8PDw8fHx/f39/f39/f39/f39/f39+vr6+/v79PT08fLx8fHx/f39/v7+9fX19PT0+Pj4',
      '+Pj4+vr69/f39PX1+Pj4+Pn5/f39/f39/f39/f39/f39/Pz89/j49fX19vb29/j49vf2/f39/f39/f39/f39/f39+vr6+/v79PX18/Tz8/Tz8/Tz9PX09fX1////+Pj4',
      '+Pj47/Dw7u7u7u/v7u7u/f39/f39/f39/f39/f39/f39+/v77+/v7O3t7u/v6+zs/f39/f39/f39/f39/f39/f39+/v7+vv75ujn7/Dv9fX19fX19vb29/f3/Pz8+Pj4',
      '+Pj49PX18PHw9PX1/f39/f39/f39/f39/f39/f39+fn5+Pn48PHx8vPz9PX1/f39/f39/f39/f39/f39/f399vf2+vr6+fn5tby5tr27ucC9srm2sLa0sLa0x8vK+Pj4',
      '+Pj4/////////////////////////////////////////v7+9fb19fX19vf29PX09fb19PT0/////////////////Pz8+fn5qLCtq7OwrbWyp6+so6uooquov8TC+Pj4',
      '+Pj48PHx7u/v7O3t9fX1/f39/f39/f39/f39/f39/f39/f7+/////////////////////////////////////////Pz8+vr66Orp7e7t6+3s7/Dw9vb29PX1/f39+Pj4',
    ],
  },
  {
    id: 'adatgyujto',
    fajl: 'public/work/demo-adatgyujto-1200.webp',
    sha256: '9b3bd438521f1b31ede3f66ee918f1c5c3539e265136a6234e0d7772495ce01e',
    szelesseg: 1200,
    magassag: 750,
    oszlop: 32,
    sorok: [
      '+Pj47e7u+Pj49/f3+/v7////////////////////////////////////////////////////////////////////////////////////9vb29fb29/f3+Pj49vb2/Pz8',
      '8vPz7/Hx8vPz7e7u8vPz9PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX19PX18vTz8vPz8vPz8vTz8vPz9PX0',
      '8/Pz8vLy9fX18/Pz9PT09vb29PT09PT09vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb2',
      '7+/v2dra2NrZ2NnZ4uPi1tjX3+Dg2tva3d3d8vLy9vb29vb29vb29vb29vb29vb29vb29vb29vb29vb25ern4OXi4OXi3+Xi4ebj7vHw6u3s6uzr5+rq7O/u6+7t9PX1',
      '7u/v3eDe5efm6erp7e7u6uvq7u/u6uvr7O3t6+zr6+zs6evq7e7u7O3s6evq6uzr7e7t7O3s9vb29vb27O/t7PDt7PDt6+/s7O/t8PLx9fb29Pb19PX19fb29fb29PX1',
      '8vPz7u/u7e7t6+zs6uzr7u/v9vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb2',
      '9vb09vTw9vXv9vXw9vXw9vXw9vTw9/Xw9vXw9vXw9vXw9vTv9vXw9vXw9/Xx9/Xw9vXw9/Xw9vXw9/Xw9/Xw9/Xw9/Xw9vXw9/Xx9/Xw9vXw9vXw+Pbx+Pbx+Pbx9vb0',
      '9vbz7uzm7+3n8O7o8O7o8O7o8O7p8O7o8O7o8e/p7+3n8O7o7+3n8O7o8O/p8e/p8e/p8e/p8fDq8O7o7+3n8fDq7+7o7+3n8O7o8fDq8O7o8O7o+Pbx+Pbx+Pbx9vb0',
      '8vLy6+3s6evq6uvr6uvq7u/v7e7u6+zr6+3s8vLy9vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb29vb26ezr4+bk8vTz',
      '8/T06Ovp7vDv8PLx8PLx8PLx8PLx8PLx8PLx7vHv8fPy6+7s6u3r8PLx8PLw8PLw8PLw8PLw8PLw7/Lw7fDu8fLx6u3r6ezq7vDv8PLx8PLx8PLx8PLx8PLx7fDu8/Tz',
      '+Pj47/Dv8fLy9PX19fX1/f39////////////+vv7+fn59fX16+zr9fb2/////////////////////v7++fr5+Pj46Ono6uvr8/Tz////////////////////+fr5+Pj4',
      '+Pj49vf29PX1+Pj4/v7+/Pz89PX0+Pj4/v7+/v7++vr6+Pn49PT09vb2/v7+/v7+9vf39PX0/v7+/v7+/v7++fn59PX09fX19fb1/v7++vv79PX0+vv6/v7+/v7++Pj4',
      '+Pj47e7u9fX1/v7+/v7++vr67+/v+vr6/v7+/v7++vr68/Tz7u/v/Pz8/v7+/v7+8PDw9PX0/v7+/v7+/v7++fn57Ozs9vb2/v7+/v7+9vf38/T0/v7+/v7+/v7++Pj4',
      '+Pj48PHw+fr5////////+vr68fHx9vb2+Pn4////+vr68/Pz9/f3/f39////////7O3s9/f39fb1/v7+/v7++fn58PHw+/v7////////9vb29fb19fX1+/v7////+Pj4',
      '9/f3+Pj4/Pz8/Pz8/Pz8+/v7+fn5/Pz8/Pz8/Pz8+fn5+Pj4/Pz8/Pz8/Pz8/Pz89vb2/Pz8/Pz8/Pz8/Pz8+Pj4+Pj4/Pz8/Pz8/Pz8+fn5+/v7/Pz8/Pz8/Pz8+Pj4',
      '9/f3+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v79vf2+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v79/f3',
      '+Pj47u7u7u/v6erq+fn5////////////////////////////////////////////////////////9vf29fb1+fr59/f38/Pz6+zs7O3t////+fr6+Pj49fb19/j3+Pj4',
      '+Pj48vPz/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7++fn5/Pz8/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+9/f3+Pn59fX19fb1/v7+/v7+/v7+/v7+/v7++Pj4',
      '+Pj49vf38vLy8PDw7/Dv7u7u7O3s8PHx/f39/f39+/z8+fv67e7u7e7u7e7u8fHx/f39/f39/f39/f39/f39+vv69/f3/Pz8/Pz8/Pv8/Pz8/Pz8/Pz8/Pz8/Pz89/j3',
      '+Pj4+/z8+/z8+/z8+/z7+/z8+/z8+/z8+/z8/Pz8+/z8+/z7+/z8+/z8+/z8+/z7+/z8+/z8+/z8+/z8+/z8/P389/f3/Pv8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz89/f3',
    ],
  },
  {
    id: 'rollin',
    fajl: 'public/work/rollin-allomas.webp',
    sha256: 'b5fa7d9ada892c7851d9bd4b6a0a1d0c0741444dc6049a0e7c1222741e9f2d7a',
    szelesseg: 922,
    magassag: 576,
    oszlop: 32,
    sorok: [
      'VlRdcWtsPjUwYUE2XzQkaTwrhGBReHuAZVhVdm1tfXNxjIOEXTYmdmBag1dDpYNslJuOSGdAT3RCco1hh4txl517cY5nX31WY39ZorSXb3BdhYqJioWCpqGgmZqVobbB',
      'cHSBh4mRS0dGdVpSeEw6jF5LraWpn6izm5idqqerqa61lo+TkmNRsKKip3tki5R9YX1aSGZCSV4+foB0e4Bpw7y/k5mJiZaSo7OyvL/BnZ+hjomMdWppmZiYiYyJjay6',
      'nKe1oai1bG93jnl3kGJRr5uXxM7Zx9DZxcbMy8LD3eDk1c/SvpiI4MzHzKaUnpaUUlZYZmpqcFtjoXB8oJWet7rDsre+qrS5wsvYsbvCs76+mK2zlKivjn9/tLKnvMfD',
      '0tflztPgyMvYt62xo4B1xq2l29HQ28zIy6+ryKKb17Kp4L+x2Lao6se53b6on6KGdn9pipdujo9ygnB6lZWgnqGpubrAury8j5SUbnV9dolxf5Rugp5jhpp6u8O08fDv',
      'ybi10bm0zbKpqJOHr5SGvp+XuaOdjHt4poiEvZyUnYKAiHZzuqSYop2HfIhpUFxIa4BXepNXp75/x9OnfINumqt6qbiIr8SJpcF4RU88i7JUirNRfZ5ohJh5nKyQxs+/',
      'rpmO0bWthHVqmYp+wqecxaOb2r60gmxoyKeYwqeev7Osa2lgipR2d4trcYpfYXxVbIFdkKJ4rbWNtLicjJF2qK+dtbGyure6tbGwp6imjqqGiaWDiKKEe4yCeImAZ3lp',
      'iYJ1h4F0Z19Wg3Vrz7Srx6WavaebkIB7opGLnJKTnZaRjoqJYGtlXG9hWm9eXG1ibnZycnl1bXd0c3d+cXF6fH6IeHmBfHyDeXh/WVpaKDEnVldNOjk9TEpQTU1SJCko',
      'QUo5SVBAZ2hcnpeI2b+2v6egTklLUlhLU1tGYW5BfX1ncH1lcXlnmpWFw7y0qq2ajY2Jr6urvLe4t7G1mJGVqqGjpZ2Top2RlZyKSF07ZGxUnJN6OT00KVYvKmIwNFc3',
      'LTYpOUQyYGhVbnlnzcjE18/MgH5/h4SBfH5xYX9OiI+Oa4xeX3NVaoNPdJBiaodPUGM/X3tNXHtEbYVUanlYjI2BkI+Dc4tYXIJIRF85iYt0nZd6Lj0rNEk3HyMiO0s7',
      'PEk4Pkw6Mj4vPEc2i4JttqyjioKBeHdzhoeDepN6lpufaIRjaWxeg5BuXXNPRWA6Pk07Rl8/TG07QmMxP2AuW21RUHRDRXExQmwrPFsyUWdJenphJCcjOz48LDsvNkY3',
      'OUQ2OUQ5QVJEPUc5bGxRZXBRXl1TNDowTVFQc4BqPEJEc3pmZGZZiZJ7KzQmJy8mKCsvKTQpM0UuO081MT0xMUAwNEstJjwgNEkvIywmMzw4Mz8sIBwhODc6OTs7MTgx',
      'MTsxOkg5SWZHWWdXX2pQfoBrmZWNQ0NGWlllp6KfeXR2kY+Hcm9vQ0c7FxsVEhkQNDRALC8vKzcsISoeMjo4Mzc6HCMaKTAnKTAnQEJJLjI1M0UvK0ouVVNYYF1jOD46',
      'Ojo1WFlTjYqLm5mXn5yVzcXEwbi5S0lVTk1co5yeyL/Aq6OnXVtqe3NveW9oXldcXVtuTkhEW1FKb2ZednWFcW53eXFrf3dveXBpamt4cnSCYmBbHzkhIUolIUQkKD0o',
      'LC0nT1FKt7KwrKajurKyoZuhmpahZGJxgHl8wrq/p6Gqg4OXaWBkua6rpJmcjo2gbGh2kYF5pZaOopWSmJqwj4uXlouGoZWNm4+HkZOjj5SnkIqJNDM2EREWEBAVYl9e',
      'PUA6REk/i4qD1MnHnpKXOT9DUFJYgXp6w7q2lYqNPUBJYV5os6afvK6pZlpeVVVgeW1up5eMr6GYl42LW0tUh4KKnpSNqp+XnZOKdG91ZU9Yi4WFjoR6lIh7kod4lot9',
      'kIyKb21npaCZwLiyopqWR0VCn5eTzcS/1MnElIyIPDc2pJaRsqKclYSBTkhJOzMyjn52rqCWq52UhHhyPzxAfHJupJmSrqSaoZaNcmdhODQ3gnp0m5KIoZeLnJGDnJGF',
      '0snGw7q20MfDy8G7taqjxLy2ysG8ycC6wbWtr6CYs6ijuaqkiHh2empqW05MfnFuo5WNs6WbrZ6VgnRsYVVOnZGJppuTsqien5aMjIB3Rjw2iYB4nJSKpJuRopiOn5WL',
      '1czG1MvGzsXAycG6zsbAz8fBy8O9y8K5zsS70ca/z8O8sKKcqJmUqZqUsKGappiQuKmguaujtaegnpGJr6GXs6edtKiftKqhppyTrKKam4+FpJqRrKOZopmPq6OZqJ+V',
      'uLOjzsfBzMS9y8O7yMC4w7u1vbWtycC4y8C30MW9s6efqZuTrqCXq52VqJqSrZ6Wr6CZrqCZsKSdppqRtamgsqefsqifsaeeppySrKGXqJ2So5qQp56VnZWKqKCWo5qQ',
      'qambpaSYwruxta6kw7qyvrWtwrixv7Wuxbu0u7CqqJyVopSMppeQopWOjYJ5qJmSrJ2Wr6CasaWeq56Xtqqjs6mjtKqks6mkopiPrKCWqp+Uqp6UqJ2TnJKGpJmNo5mO',
    ],
  },
  {
    id: 'lelek-es-nyelv',
    fajl: 'public/work/lelek-es-nyelv.webp',
    sha256: '5f4ffc0417ad342a4a578fe23341c9a8ad60bded425ca63fd7c8dc9eccbc58f4',
    szelesseg: 1280,
    magassag: 800,
    oszlop: 32,
    sorok: [
      '8+7l8ezj6+fe5+Tb8ezj8+7l8+7l8+7l8+7l8+7l7+rh8Ovi7+vh7eng7Oje8u3k7enf7eng7ung8u3k7eng8Ovi8+7l8+7l8+7l8+7l8+7l6ubd6ubd6+fe8u3k8+7l',
      '8u3k8Ovh7Ojf7Onf7Oje8Ovi8u3k8u3k8u3k8u3k8ezj8ezj8ezj8Ovi7+rh8u3k7Oje6ebc6ufc7One6ebb6+jd7One7Onf7One7One7One5uTZ5ePY5ePY6+jd7Onf',
      '8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFrbiirbiirbiirbiirbiirbiirbiirbiirbiirbiirbiirbiirbiirbiirbii',
      '8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFrbiirLehrbiirLehrbiirLehrbiirLehrbiirLehrbiirLehrbiirLehrbii',
      '8+7l8+7l8uzj6ubd6ubd6OXb6+fe6OXb6ubd7ejf8+7l8+7l8+7l8+7l8+7l8+7l0tTFrbiirbiirbiirLagrLehrLehrbiirbiirbiirbiirbiirbiirbiirbiirbii',
      '8+7l8+7l2dbO09HJ4+DX4d7V6OPa6eXc5+Pa4t/W5ODX7+rh8+7l8+7l8+7l8+7l0tTFrbiirLehrLehqrSeq7ags7ynu8Kuu8Svtr+qrrijrbiirLehrbiirLehrbii',
      '8+7l8+7l0tDHxsW9xsS80M7GxsS8xMO72tfOzcvDysjA5uLa8+7l8+7l8+7l8+7l0tTFq7agq7agqrWfrrijwsq3ydG8x866xs65x823x8u0uL6orbiirbiirbiirbii',
      '8+7l8+7l6dzT6dzS6t7U69/V7uXc5tbM59fN7+bc8+7l8+7l8+7l8+7l8+7l8+7l0dLDrLehrLehr7SdxsSwydK7zdfBzNfBx9G7w824wsmzxMautLmjrbiirLehrbii',
      '8+7l8+7l5dTK3MS44Mu/4MzA49HG28G228K36dvR8+7l8+7l8+7l8+7l8+7l8+7l0dPErbiirbiiuMCrx9C7ytO+0tzG0NrExtC6wcy2vcexvMCpxL2oq7WfrLehrbii',
      '8+7l8+7l6NvR7+bd7ePZ7+bd7uXc8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFq7agrLehwsm1xtC5ytO+xtC7tL+ssbyor7mltL+qt72owrijsrmiq7agq7ag',
      '8+7l8+7l5tbM28K23MO43ca638m98u3k8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFrLehq7agxMy3xM64xc+5o66ctMCrq7aipK+bsbymrragt7Cctrmirbiir7Kc',
      '8+7l8+7l8+7l8+7l8+7l8Ofe7+je8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFqLOdrLehv8exw823v8m0vciyr7mlqbSgrLahqbOdpq6Ys6uWsreirLehrbag',
      '8+7l8+7l6ebc6OXb5+Xb6OXb5+Xb6ebc5+Ta6ebc6ubc5uPZ6Obc5uTZ8u3k8+7l0tTFq7ahrbiitL2ovsiyusSuucSutL+prrmjqrWfoqyWoaaStKuVrLehrLehrLag',
      '8+7l8+7l5OHX393T4t/V6OXb6ebc5+Ta6ebc6ebc6ebc5eLZ6+fe7enf8+7l8+7l0tTFprGcrLehrbiiub+puL6qsrumw8m53d7T3d7U397V4+DX6eXc6ung7OviqrWf',
      '8+7l8+7l8u3k8Ozi8ezj8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFprKcrbiirbiirbiiubqjt7Sfzc3A+PTt+/jy+/jy+/jy+/jy+/jy+/jyqrOe',
      '8+7l8+7lt7auoaGaoKCZoJ+YoaCZnJuUs7Kq8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFp7KdrLehrbiirbiirbiirbafy8u98u7o6+rj7+7n8O/o7+7n+/jy+/jyq7Sh',
      '8+7l8+7ls7KroqOcnp+XoqScoqScmJmSsLCo8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFqrWgrbiirbiirbiirbiiq7WfxMm77ezl5OPc5OPd4eHa29zV+PXv+/jyr7el',
      '8+7l8+7l697T6t/V6OXb6ufd6+fe7Onf7Oje7ung8+7l8+7l8+7l8+7l8+7l8+7l0tTFp7KdrLehrbiirLehrbiiq7Wfwca39vPt9PLs+Pbv+fbw+vjy+/jy+/jysrqo',
      '8+7l8+7l7+fd8Onf7urh8Ovi8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFq7Wgrbiirbiirbiirbiiq7agvsS0+Pbv9/Xu9PLr8e/o7u3m6+rj6engsbqn',
      '8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l8+7l0tTFrbiirLehrbiirLehrbiirLahprCbnqiTmqaRmqaRnKaSnKeSnaiToKuWp7Kc',
    ],
  },
]
// </generated:munkak>

export interface MunkaKep {
  id: MunkaId
  fajl: string
  /** The URL the site serves the picture from. */
  utvonal: string
  sha256: string
  szelesseg: number
  magassag: number
  racs: { oszlop: number; sor: number }
  sorok: readonly string[]
}

/** The works station's pictures, in the order of the home page's controller keys. */
export const MUNKA_KEPEK: readonly MunkaKep[] = MUNKA_KEP_ADAT.map((k) => ({
  id: k.id,
  fajl: k.fajl,
  utvonal: k.fajl.replace(/^public/, ''),
  sha256: k.sha256,
  szelesseg: k.szelesseg,
  magassag: k.magassag,
  racs: { oszlop: k.oszlop, sor: k.sorok.length },
  sorok: k.sorok,
}))

/** A picture's block means as RGB bytes (`oszlop` x `sor` triples, row-major from the top); a fresh array on every call. */
export function munkaRGB(k: MunkaKep): Uint8Array {
  const { oszlop, sor } = k.racs
  const ki = new Uint8Array(oszlop * sor * 3)
  k.sorok.forEach((s, r) => {
    const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
    if (b.length !== oszlop * 3) throw new Error(`munka-mintak: ${k.id} row ${r} has ${b.length} bytes, expected ${oszlop * 3}`)
    ki.set(b, r * oszlop * 3)
  })
  return ki
}
