import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { scriptAttrsAllowed } from './lib/privacy-script-attrs.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n')
const article = html => {
  const matches = [...html.matchAll(/<article class="pr-szoveg">([\s\S]*?)<\/article>/g)]
  assert.equal(matches.length, 1, 'The notice must have exactly one canonical article')
  return matches[0][1].trim()
}
const source = article(read('adatkezeles/index.html'))
const built = read('dist/adatkezeles/index.html')
const sha = createHash('sha256').update(source).digest('hex')
assert.equal(sha, read('docs/privacy-content.sha256').trim(), 'Review wording changes before updating the privacy fingerprint')
assert.equal(article(built), source, 'The build changed the privacy article')
// The page's own scripts only (the shared head snippet and its module: the theme switch); no embedded service, no measurement, no form.
assert.doesNotMatch(built, /<iframe\b|<form\b/i, 'The notice must work without JavaScript or embedded services')
const scripts = [...built.matchAll(/<script\b([^>]*)>/gi)].map((m) => m[1].trim())
assert.ok(scripts.every(scriptAttrsAllowed), `The notice may carry only its own scripts: ${JSON.stringify(scripts)}`)
assert.ok(Buffer.byteLength(built) < 26 * 1024, 'Keep the notice small') // TEMPORARY (owner, 2026-11-17): the shared header, footer and head scripts; built notice 23.8 KB. To be cut back in PR 9. 24 KB -> 25 KB for the footer's link to the CRA page (the preview build carries it with its open-question marker; the live build only once the page is live); the raise awaits the owner's approval. 25 KB -> 26 KB (2026-12-31) for the legal basis of company representatives and of error reports (GDPR Art. 13(1)(c)-(d)): merging this change is the approval.
assert.ok(read('dist/weboldal/index.html').includes('href="/adatkezeles/"'), 'Missing the privacy link in the offer page footer')
console.log(`Privacy source and build match: SHA256 ${sha}`)
