// Service worker mínimo apenas para permitir instalação como PWA
// e abertura rápida — nenhuma mensagem ou dado pessoal é salvo em cache.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/webhook/')) return;
  event.respondWith(fetch(event.request));
});
