// Sin conexión: la página se pide a la red y, si falla, sale de la copia guardada.
// Los archivos de assets/ llevan un hash en el nombre, así que la copia guardada nunca caduca.
const CACHE = 'mi-rueda'

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(precargar())
})
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

async function precargar() {
  const cache = await caches.open(CACHE)
  const lista = await (await fetch('./precarga.json', { cache: 'no-store' })).json()
  await cache.addAll(['./', ...lista])
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  e.respondWith(responder(request))
})

async function responder(request) {
  const cache = await caches.open(CACHE)
  const inmutable = new URL(request.url).pathname.includes('/assets/')
  const guardada = await cache.match(request, { ignoreSearch: true })
  if (inmutable && guardada) return guardada
  try {
    const nueva = await fetch(request)
    if (nueva.ok) await cache.put(request, nueva.clone())
    return nueva
  } catch (error) {
    if (guardada) return guardada
    throw error
  }
}
