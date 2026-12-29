// Service worker mínimo para instalar o aplicativo e receber o "Compartilhar"
// do celular. O que foi compartilhado fica só no aparelho e é apagado assim
// que a página o lê.
const SHARE_CACHE = 'compartilhado';

async function receiveShare(request) {
  try {
    const form = await request.formData();
    const cache = await caches.open(SHARE_CACHE);
    await Promise.all((await cache.keys()).map((key) => cache.delete(key)));
    const text = ['title', 'text', 'url']
      .map((name) => String(form.get(name) || '').trim())
      .filter((value, index, all) => value && all.indexOf(value) === index)
      .join('\n');
    await cache.put('/compartilhado/texto', new Response(text));
    const file = form.get('arquivo');
    if (file && file.size) {
      await cache.put(
        '/compartilhado/arquivo',
        new Response(file, { headers: { 'content-type': file.type, 'x-nome': encodeURIComponent(file.name) } })
      );
    }
    return Response.redirect('/?compartilhar=1', 303);
  } catch {
    return Response.redirect('/?compartilhar=falhou', 303);
  }
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/compartilhar') {
    event.respondWith(receiveShare(event.request));
    return;
  }
  if (event.request.method !== 'GET') return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/webhook/')) return;
  event.respondWith(fetch(event.request));
});
