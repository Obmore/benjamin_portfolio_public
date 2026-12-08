// Entry of a subpage's live world (src/site/vilag-aloldal/vilag-aloldal.ts). The page's entry (megrendeles.ts) appends it as a script of its own (`?worker&url`, bundled on its own: no chunk is
// shared with another entry, no new head tag) only when the head script chose the world's layout; it must not rely on worker globals.
import { vilagAloldalIndit } from './vilag-aloldal/vilag-aloldal.ts'

try {
  vilagAloldalIndit()
} catch {
  document.documentElement.classList.remove('al-vilag-var', 'al-vilag-kesz', 'al-vilag-dokk')
}
