// TypeWords Studio · 2026-12-13 · GPL-3.0
import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = '.output/public'
async function filesBelow(directory) {
  const entries = await readdir(join(root, directory), { withFileTypes: true })
  const files = await Promise.all(
    entries.map(entry => {
      const path = directory + '/' + entry.name
      return entry.isDirectory() ? filesBelow(path) : [path]
    })
  )
  return files.flat().sort()
}

// Nuxt's client entry and lazy locale chunks are shared with the original pages.
const assets = [
  'phrases/index.html',
  'phrase-studio.webmanifest',
  'phrase-icon-192.png',
  'phrase-icon-512.png',
  ...(await filesBelow('_nuxt')).filter(path => /\.(js|mjs|css|woff2?|json)$/.test(path)),
  ...(await filesBelow('_i18n')).filter(path => path.endsWith('.json')),
]
const hash = createHash('sha256')
for (const path of assets) hash.update(path).update(await readFile(join(root, path)))
const source = `// TypeWords Studio · 2026-12-13 · GPL-3.0
const base = new URL('../', self.registration.scope)
const prefix = 'phrase-studio:' + base.pathname + ':'
const cacheName = prefix + '${hash.digest('hex').slice(0, 16)}'
const assets = new Set(${JSON.stringify(assets)}.map(path => new URL(path, base).href))
const entry = new URL('phrases/index.html', base).href
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (event.request.mode === 'navigate' && url.origin === base.origin &&
      [new URL('phrases/', base).pathname, new URL(entry).pathname].includes(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request, { cache: 'no-cache' })
        if (response.ok) return response
        const cache = await caches.open(cacheName)
        return (await cache.match(entry)) || response
      } catch (error) {
        const cache = await caches.open(cacheName)
        const fallback = await cache.match(entry)
        if (fallback) return fallback
        throw error
      }
    })())
  } else if (assets.has(url.href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(event.request)).then(hit => hit || fetch(event.request)))
  }
})
`
await writeFile(join(root, 'phrases/sw.js'), source)
console.log('Prepared offline phrase practice (' + assets.length + ' local assets).')
