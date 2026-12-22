// Retire the cache-first worker shipped by the old standalone prototype.
// This worker does not intercept requests or cache application HTML.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await caches.delete('th-living-v1');
  await self.clients.claim();
  await self.registration.unregister();
})()));
