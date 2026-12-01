/* Keep the explicitly saved recordings and the versioned app shell on this device. */
const shellCache = 'noor-shell-v1';
const audioCache = 'noor-audio-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

function isAppAsset(url) {
  return url.origin === self.location.origin && url.pathname.startsWith('/assets/');
}

async function cacheAppAsset(request) {
  const cache = await caches.open(shellCache);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone()).catch(() => {});
  return response;
}

async function navigate(request) {
  try {
    return await fetch(request);
  } catch {
    const saved = await (await caches.open(shellCache)).match('/');
    return saved || Response.error();
  }
}

async function serveAudio(request) {
  const saved = await (await caches.open(audioCache)).match(request.url);
  if (!saved) return fetch(request);
  const range = request.headers.get('range');
  if (!range) return saved;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return fetch(request);
  const content = await saved.blob();
  const n = content.size;
  const start = match[1] ? Number(match[1]) : Math.max(0, n - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(n - 1, Number(match[2])) : n - 1;
  if (start >= n || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  }
  return new Response(content.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': saved.headers.get('content-type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${n}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.destination === 'audio') {
    event.respondWith(serveAudio(request));
  } else if (isAppAsset(url)) {
    event.respondWith(cacheAppAsset(request));
  } else if (request.mode === 'navigate' && url.origin === self.location.origin && url.pathname === '/') {
    event.respondWith(navigate(request));
  }
});
