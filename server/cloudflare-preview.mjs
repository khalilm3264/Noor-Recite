import { httpServerHandler } from 'cloudflare:node';
import { createApiApp } from './api.ts';

const port = 3000;
// Never pass bindings or process.env into this public, routing-only preview.
createApiApp({}, 'keyless-preview').listen(port);
export default httpServerHandler({ port });
