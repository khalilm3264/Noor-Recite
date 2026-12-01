import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApiApp } from '../server/api.ts';

const wav = Buffer.from('UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA', 'base64');

test('TTS serves WAV bytes from a fixture provider and caches a repeated request locally', async (t) => {
  const originalFetch = globalThis.fetch;
  let providerCalls = 0;
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.hostname === '127.0.0.1') return originalFetch(input, init);
    assert.equal(url.hostname, 'generativelanguage.googleapis.com');
    assert.match(url.pathname, /:generateContent$/);
    providerCalls++;
    return Response.json({
      candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: wav.toString('base64') } }] } }],
    });
  });

  const server = createApiApp({ GEMINI_API_KEY: 'offline-test-fixture' }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const health = await fetch(`${origin}/api/tts/health`);
  assert.equal((await health.json()).ok, true);

  for (let i = 0; i < 2; i++) {
    const res = await fetch(`${origin}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ text: 'مرحبا' }),
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /^audio\/wav/);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), wav);
  }
  assert.equal(providerCalls, 1);
});
