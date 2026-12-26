// Keeps the last copy of each page so practice works without a connection. The network always comes first.
const BOX = 'interactup-1', START = ['/', '/hall', '/progress', '/speak', '/together']
self.addEventListener('install', e => { e.waitUntil(caches.open(BOX).then(c => Promise.allSettled(START.map(u => c.add(u)))).then(() => self.skipWaiting())) })
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('interactup-') && x !== BOX).map(x => caches.delete(x)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/reels/')) return
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(BOX).then(c => c.put(e.request, copy)).catch(() => {})) } return r }).catch(async () => (await caches.match(e.request, { ignoreVary: true })) || (e.request.mode === 'navigate' && ((await caches.match(u.pathname, { ignoreVary: true })) || (await caches.match('/hall', { ignoreVary: true })))) || Response.error()))
})
