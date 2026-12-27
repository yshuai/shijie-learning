// Source for the generated study-worker.js. The builder adds the version and
// allowlist. This is registered only after the learner opts into offline use.
const base = self.registration.scope
const prefix = 'shijie-offline/' + base + '/'
const key = prefix + revision
const files = resources.map((name) => new URL(name, base).href)
const entry = new URL('index.html', base).href

async function download() {
  const cache = await caches.open(key)
  // addAll commits the group together. Keep the previous edition on failure.
  await cache.addAll(
    files.map((url) => new Request(url, { cache: 'reload', credentials: 'omit', redirect: 'error' })),
  )
}
self.addEventListener('install', (event) => {
  event.waitUntil(download().then(() => self.skipWaiting()))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== key) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('message', (event) => {
  const reply = event.ports[0]
  if (!reply || !['shijie-status', 'shijie-repair'].includes(event.data)) return
  event.waitUntil(
    (async () => {
      try {
        if (event.data === 'shijie-repair') await download()
        const cache = await caches.open(key)
        const saved = new Set((await cache.keys()).map((request) => request.url))
        reply.postMessage({ ready: files.every((file) => saved.has(file)), revision })
      } catch {
        reply.postMessage({ error: true })
      }
    })(),
  )
})

async function serve(request, local) {
  // Visits use the online HTML when reachable. Cached code and artwork are
  // replaced as one version when a new worker finishes installation.
  if (request.mode !== 'navigate') {
    return (await caches.match(local, { cacheName: key })) || fetch(request)
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3200)
  let response
  try {
    response = await fetch(request, { signal: controller.signal })
    if (response.ok) return response
  } catch {
    // Slow and disconnected networks both fall back to the same snapshot.
  } finally {
    clearTimeout(timer)
  }
  return (await caches.match(local, { cacheName: key })) || response || Response.error()
}
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  url.hash = ''
  url.search = ''
  const local = url.href === base ? entry : url.href
  if (files.includes(local)) event.respondWith(serve(request, local))
})
