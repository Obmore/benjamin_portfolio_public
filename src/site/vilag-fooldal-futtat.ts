// Entry of the 3D world home page (src/site/vilag-fooldal/vilag-fooldal.ts). main.ts loads it through a <script type=module> that Vite bundles on its own (`?worker&url`, then a
// <script> element; it must not rely on worker globals), so no chunk is shared with another page entry and no new head tag appears.
import { vilagFooldalIndit } from './vilag-fooldal/vilag-fooldal.ts'

try { vilagFooldalIndit() } catch { window.dispatchEvent(new Event('vilagfooldal:sima')) }
