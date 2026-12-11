// Offline app shell only. Never cache Supabase API, auth, or private responses.
const CACHE = 'isa-do-tokyo-offline-v1';
const ROOT = new URL('./', self.location.href);
const SHELL = new URL('index.html', ROOT).href;
const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all([
      cache.add(new Request(SHELL, {cache:'reload'})),
      cache.add(new Request(SDK, {mode:'cors',cache:'reload'}))
    ]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('isa-do-tokyo-offline-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === ROOT.origin &&
      (url.pathname === ROOT.pathname || url.pathname === new URL(SHELL).pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const response = await fetch(req, {signal:controller.signal});
        if (!response.ok) throw Error('App unavailable');
        try { await cache.put(SHELL, response.clone()); } catch (_) {}
        return response;
      } catch (_) {
        return (await cache.match(SHELL)) || new Response('請連線後重新開啟旅遊網站。', {
          status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}
        });
      } finally { clearTimeout(timer); }
    })());
  } else if (url.href === SDK) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(SDK, {ignoreVary:true})) || fetch(req);
    })());
  }
});
