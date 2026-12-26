// MAGIC 365 service worker: offline shell + push notifications.
const CACHE = 'magic365-v10';
const SHELL = ['./', './app.js', './app.css', './styles.css', './img/icon-192.png', './img/icon.svg'];
// Links from the server say /magic365/...; open them inside this app's own address (Railway or jitendrakhimlani.com/m365).
const here = (u) => (!u ? self.registration.scope : u.startsWith('/magic365/') ? new URL(u.slice(10), self.registration.scope).href : new URL(u, self.registration.scope).href);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  // Network first, cache as fallback, so updates show up straight away.
  e.respondWith(fetch(e.request)
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});

self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data && e.data.text() }; }
  self.clients.matchAll({ type: 'window' }).then((list) => list.forEach((c) => c.postMessage({ type: 'update' })));
  e.waitUntil(self.registration.showNotification(data.title || 'MAGIC 365', {
    body: data.body || '',
    icon: './img/icon-192.png',
    badge: './img/icon-192.png',
    data: { url: here(data.url) },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.url.startsWith(self.registration.scope));
    return open ? open.focus() : self.clients.openWindow(url);
  }));
});
