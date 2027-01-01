const CACHE_NAME = "gms-teach-shell-v16";
const APP_SHELL = ["/", "/index.html", "/manifest.webmanifest", "/glass.css", "/glass.js", "/marathon.js?v=2", "/video-questions.js?v=2", "/courses.js?v=3", "/account.js?v=1", "/i18n.js?v=2", "/coin.webp", "/backdrop.webp", "/icons-3d/letters.webp?2", "/icons-3d/timer.webp?2", "/icons-3d/calendar.webp?2", "/icons-3d/cards.webp?2", "/icons-3d/target.webp?2", "/icons-3d/book.webp?2", "/icons-3d/chat.webp?2", "/a2-telc.json"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const appShell = event.request.mode === "navigate" || ["/", "/index.html", "/manifest.webmanifest", "/glass.css", "/glass.js", "/marathon.js"].includes(url.pathname);
  if (appShell) {
    event.respondWith(fetch(event.request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)); }
      return response;
    }).catch(() => caches.match(event.request).then(cached => cached || caches.match("/index.html"))));
    return;
  }
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)); }
    return response;
  }).catch(() => caches.match("/index.html"))));
});