#!/usr/bin/env node
// Fills in each entry's `commit` and `manifestDigest` from GitHub: the commit the version's tag points at, and the
// SHA-256 of that commit's haku-extension.json. Haku refuses a curated release that no longer matches both, so a
// moved tag or a rewritten release can't slip in after review. Run it after changing a version, review the diff,
// and commit. Set GITHUB_TOKEN to avoid GitHub's anonymous rate limit.
//
//   node scripts/pin.mjs          update haku-catalog.json
//   node scripts/pin.mjs --check  fail if any pin is missing or out of date
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'

const file = new URL('../haku-catalog.json', import.meta.url)
const check = process.argv.includes('--check')
const token = process.env.GITHUB_TOKEN

async function get(url) {
  // The token is for the API only; raw files are public.
  const api = url.startsWith('https://api.github.com/')
  const headers = { 'user-agent': 'haku-extension-catalog', ...(api ? { accept: 'application/vnd.github+json' } : {}),
    ...(api && token ? { authorization: 'Bearer ' + token } : {}) }
  const response = await fetch(url, { headers })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return response
}

/** The commit a tag points at, following annotated tags. */
async function tagCommit(repository, tag) {
  let { object } = await (await get(`https://api.github.com/repos/${repository}/git/ref/tags/${tag}`)).json()
  for (let depth = 0; object.type === 'tag' && depth < 4; depth++) {
    object = (await (await get(`https://api.github.com/repos/${repository}/git/tags/${object.sha}`)).json()).object
  }
  if (object.type !== 'commit') throw new Error(`${repository} ${tag} doesn't point at a commit`)
  return object.sha
}

const catalog = JSON.parse(await readFile(file, 'utf8'))
let stale = 0
for (const entry of catalog.repositories) {
  const commit = await tagCommit(entry.repository, 'v' + entry.version)
  const manifest = Buffer.from(await (await get(`https://raw.githubusercontent.com/${entry.repository}/${commit}/haku-extension.json`)).arrayBuffer())
  const manifestDigest = createHash('sha256').update(manifest).digest('hex')
  if (entry.commit !== commit || entry.manifestDigest !== manifestDigest) {
    stale++
    console.log(`${entry.repository} ${entry.version}: ${commit} ${manifestDigest}`)
  }
  entry.commit = commit
  entry.manifestDigest = manifestDigest
}
if (check) {
  if (stale) { console.error(`${stale} pin(s) missing or out of date. Run node scripts/pin.mjs.`); process.exit(1) }
} else await writeFile(file, JSON.stringify(catalog, null, 2) + '\n')
