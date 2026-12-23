self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('LifePilot reminder', { body: e.data?.json().body, icon: '/icon-192.png' })))
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow('/')) })
// Offline app shell: network first, cached copy as a fallback. API data is never cached.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api')) return
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open('shell-v1').then(c => c.put(e.request, copy)) }
    return r
  }).catch(() => caches.match(e.request).then(r => r || Response.error())))
})
