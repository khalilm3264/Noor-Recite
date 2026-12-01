import assert from 'node:assert/strict';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:3000');
const request = (pathname) => fetch(new URL(pathname, base), { signal: AbortSignal.timeout(15_000) });

const home = await request('/');
assert.equal(home.status, 200, 'Reader should return HTTP 200');
const html = await home.text();
assert.match(html, /<div id="root">/);
const assets = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), ([, url]) => url);
assert(assets.some((url) => url.endsWith('.js')), 'Expected a built reader bundle');
for (const url of assets) {
  const asset = await request(url);
  assert.equal(asset.status, 200, url);
  const type = asset.headers.get('content-type') ?? '';
  assert.match(type, url.endsWith('.js') ? /javascript/ : /text\/css/, url);
  await asset.arrayBuffer();
}

const health = await request('/api/tts/health');
assert.equal(health.status, 200);
assert.match(health.headers.get('content-type') ?? '', /application\/json/, 'API returned something other than JSON');
const status = await health.json();
assert.equal(typeof status.ok, 'boolean');
if (process.argv.includes('--require-ai')) assert.equal(status.ok, true, 'Server-side AI key is not configured');

const missing = await request('/api/_deployment_check_missing');
assert.equal(missing.status, 404);
assert.match(missing.headers.get('content-type') ?? '', /application\/json/);
await missing.json();
console.log('Reader HTML, built assets and JSON API routing passed. AI key configured:', status.ok);

if (process.argv.includes('--expect-keyless')) {
  assert.equal(status.ok, false, 'Public routing preview must not have a synthesis key');
  const tts = await fetch(new URL('/api/tts', base), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base.origin },
    body: JSON.stringify({ text: 'مرحبا' }),
    signal: AbortSignal.timeout(15_000),
  });
  assert.equal(tts.status, 503, 'Keyless preview must decline generation');
  assert.match(tts.headers.get('content-type') ?? '', /application\/json/);
  assert.match((await tts.json()).error, /not configured/);
  console.log('TTS correctly disabled on the public routing preview.');
}
