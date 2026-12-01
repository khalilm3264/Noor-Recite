
## Serve the full app behind Cloudflare

A static Vite deployment can serve the reader but cannot run the Express API.
A deployment is incomplete if `/api/tts/health` returns the reader HTML.

1. Deploy this repository's Dockerfile to a persistent Node/container host, or
   build with `npm ci && npm run build` and start with
   `NODE_ENV=production npm start` on an always-on Node 24 host. The Docker image
   serves both the reader build and the existing Express routes on port 3000.
2. Set `APP_URL=https://noorreccite.com` on the production origin. Configure
   Gemini through the origin's server-side secret store; leave it unset while
   checking the reader and route behavior. Never put the key in a Vite
   variable, commit, Docker build arg, or client bundle. Confirm provider quotas
   before enabling public AI calls. Keep one origin process unless request and
   provider budgets are enforced across replicas.
3. Verify a staging URL, if available, with
   `node scripts/check-production.mjs https://STAGING_HOST`. For a Cloudflare
   Tunnel, create a published application route pointing at the already
   running Node service (for example, `http://127.0.0.1:3000` when cloudflared
   runs on the same host). An origin provisioned separately can instead use its
   documented custom-domain setup. Keep the origin private when using a tunnel.
4. Preserve the existing Cloudflare deployment and DNS settings for rollback.
   After staging passes, point only the site's hostname at the new origin.
   Keep API routes uncached. Leave unrelated DNS and mail records unchanged.
5. Run `node scripts/check-production.mjs https://noorreccite.com` after cutover.
   Add `--require-ai` if AI is expected to be enabled. This checks routing and
   key presence, not a billable provider call. Check the reader in a fresh
   browser and verify any enabled OAuth or AI feature with an authorized test.

### Cloudflare branch routing preview (no provider access)

The preview-specific Wrangler configuration bundles the Express routes and
serves the reader assets, with the API handled before the SPA fallback. It
intentionally takes no Gemini secret even if one is added to Preview settings.
Its health endpoint should return JSON with `ok: false`, and generation
endpoints should decline requests without making provider calls. This is not
a full provider deployment or a production cutover.

```sh
npm run build
npx --yes wrangler@4.170.0 dev --local --config wrangler.preview.jsonc
node scripts/check-production.mjs http://127.0.0.1:8787 --expect-keyless
```

Run the same smoke check against the deployment URL after a branch Preview
build. The Node integration test supplies a fixture to verify audio transport;
it does not validate the provider or playback of generated speech. Real audio
testing belongs on the protected Docker/Node staging origin with its own
server-side provider key and quotas.
