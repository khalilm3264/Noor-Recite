import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/noor-offline.js', import.meta.url), 'utf8');
type WorkerRequest = Request & { destination: string };

function worker() {
  const handlers = new Map<string, (event: unknown) => void>();
  const audio = 'https://media.example/verse.mp3';
  const home = new Response('<div id="root"></div>');
  runInNewContext(source, {
    URL, Response,
    self: { location: { origin: 'https://noor.example' }, addEventListener: (type: string, handler: (event: unknown) => void) => handlers.set(type, handler) },
    caches: { open: async (cache: string) => ({
      match: async (key: string) => {
        if (cache === 'noor-audio-v1' && key === audio)
          return new Response('0123456789', { headers: { 'Content-Type': 'audio/mpeg' } });
        if (cache === 'noor-shell-v1' && key === '/') return home.clone();
      },
    }) },
    fetch: async () => { throw new Error('Offline'); },
  });
  const respond = (request: Partial<WorkerRequest>) => {
    let promise: Promise<Response> | undefined;
    handlers.get('fetch')!({ request: { method: 'GET', ...request }, respondWith: (p: Promise<Response>) => { promise = p; } });
    return promise;
  };
  return { respond, audio };
}

test('saved offline media serves byte ranges and rejects out-of-range requests', async () => {
  const { respond, audio } = worker();
  const ok = await respond({ url: audio, destination: 'audio', headers: new Headers({ Range: 'bytes=2-5' }) });
  assert.equal(ok?.status, 206);
  assert.equal(ok?.headers.get('content-range'), 'bytes 2-5/10');
  assert.equal(await ok?.text(), '2345');
  const bad = await respond({ url: audio, destination: 'audio', headers: new Headers({ Range: 'bytes=15-' }) });
  assert.equal(bad?.status, 416);
});

test('saved shell opens offline without intercepting API calls or unrelated navigation', async () => {
  const { respond } = worker();
  const home = await respond({ url: 'https://noor.example/', mode: 'navigate' });
  assert.match(await home!.text(), /id="root"/);
  assert.equal(respond({ url: 'https://noor.example/api/tts/health', mode: 'navigate' }), undefined);
  assert.equal(respond({ url: 'https://noor.example/api/grade-recitation', method: 'POST' }), undefined);
  assert.equal(respond({ url: 'https://other.example/', mode: 'navigate' }), undefined);
});
