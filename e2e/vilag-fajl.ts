import fs from 'node:fs'
import { expect } from '@playwright/test'

/**
 * The URL of the built world file (`/vilag/vilag-<hash>.js`) that one language's pages load. The site is built in two passes into one dist/, and each pass writes its own copy of the world
 * (the English one carries the English words), so a spec cannot ask for "the" file in dist/vilag: it follows the references of the language's home page through the built scripts, by name,
 * to the one world file they name. The specs that drive the engine directly (a Hungarian page, Hungarian dialog names) take the Hungarian one.
 */
export function vilagFajl(nyelv: 'hu' | 'en' = 'hu'): string {
  const kezdet = fs.readFileSync(nyelv === 'en' ? 'dist/en/index.html' : 'dist/index.html', 'utf8')
  const sor = [...kezdet.matchAll(/(?:src|href)="\/(assets\/[\w.-]+\.js)"/g)].map((m) => m[1])
  const latott = new Set<string>()
  const vilag = new Set<string>()
  while (sor.length > 0) {
    const f = sor.pop()!
    if (latott.has(f) || !fs.existsSync(`dist/${f}`)) continue
    latott.add(f)
    const js = fs.readFileSync(`dist/${f}`, 'utf8')
    for (const m of js.matchAll(/vilag\/(vilag-[\w-]{8}\.js)/g)) vilag.add(m[1])
    for (const m of js.matchAll(/[\w.-]+\.js/g)) sor.push(`assets/${m[0]}`)
  }
  expect([...vilag], `exactly one world file that the ${nyelv === 'en' ? 'English' : 'Hungarian'} pages load`).toHaveLength(1)
  return `/vilag/${[...vilag][0]}`
}
