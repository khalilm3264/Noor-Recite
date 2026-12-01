const SHELL_CACHE = 'noor-shell-v1';
const AUDIO_CACHE = 'noor-audio-v1';
const MAX_AUDIO_BYTES = 48 * 1024 * 1024;

export async function saveReaderAudioPack(
  urls: readonly string[],
  onProgress: (saved: number, total: number) => void,
  signal: AbortSignal,
) {
  const worker = await navigator.serviceWorker.register('/noor-offline.js');
  if (!worker.active) await navigator.serviceWorker.ready;
  signal.throwIfAborted();

  // Cache only the current app shell and entry files. Study screens load on demand.
  const shell = await caches.open(SHELL_CACHE);
  const home = await fetch('/', { cache: 'no-cache', signal });
  if (!home.ok) throw new Error('Could not save the app shell.');
  const html = await home.clone().text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const entryAssets = [...doc.querySelectorAll('script[src], link[href]')]
    .map((node) => node.getAttribute('src') ?? node.getAttribute('href') ?? '')
    .map((value) => new URL(value, window.location.origin))
    .filter((url) => url.origin === window.location.origin && url.pathname.startsWith('/assets/'));
  if (!entryAssets.some((url) => url.pathname.endsWith('.js'))) {
    throw new Error('Offline downloads are available on the built site.');
  }
  for (const url of entryAssets) {
    signal.throwIfAborted();
    if (await shell.match(url.href)) continue;
    const file = await fetch(url, { signal });
    if (!file.ok) throw new Error('An app file could not be saved.');
    await shell.put(url.href, file);
  }
  await shell.put('/', home);

  const media = await caches.open(AUDIO_CACHE);
  const unique = [...new Set(urls)].map((url) => new URL(url, window.location.origin).href);
  let saved = 0;
  let cursor = 0;
  onProgress(0, unique.length);
  await Promise.all(Array.from({ length: Math.min(3, unique.length) }, async () => {
    while (!signal.aborted && cursor < unique.length) {
      const url = unique[cursor++];
      try {
        if (!(await media.match(url))) {
          const response = await fetch(url, { mode: 'cors', credentials: 'omit', signal });
          const type = response.headers.get('content-type') ?? '';
          if (!response.ok || response.status === 206 || !/^(audio\/|application\/octet-stream)/i.test(type)) continue;
          if (Number(response.headers.get('content-length')) > MAX_AUDIO_BYTES) {
            await response.body?.cancel();
            continue;
          }
          const blob = await response.blob();
          if (!blob.size || blob.size > MAX_AUDIO_BYTES) continue;
          await media.put(url, new Response(blob, {
            headers: { 'Content-Type': type.startsWith('audio/') ? type : 'audio/mpeg' },
          }));
        }
        onProgress(++saved, unique.length);
      } catch {
        // Report partial packs without claiming they are available in full.
      }
    }
  }));
  return { saved, total: unique.length };
}
