import { build } from 'esbuild';

// Resolve the Node entry points of Express's dependencies (not browser stubs).
await build({
  entryPoints: ['server/cloudflare-preview.mjs'],
  outfile: '.wrangler/noor-preview-entry.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  external: ['cloudflare:*'],
  // Wrangler normally rewrites the Node built-ins in its own bundle. Do that
  // here so bundled CommonJS dependencies can use them in this ESM entry point.
  banner: {
    js: "import { createRequire as __noorCreateRequire } from 'node:module'; const require = __noorCreateRequire(import.meta.url);",
  },
});
