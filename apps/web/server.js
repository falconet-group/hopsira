// Production web server: serves the SvelteKit build and passes /api/* through to the API
// (same origin, so SSE needs no CORS). Streams in both directions; closes the upstream
// request when the browser disconnects, so open SSE streams are counted correctly.
import http from 'node:http';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
if (existsSync(`${root}.env`)) process.loadEnvFile(`${root}.env`);

const { handler } = await import('./build/handler.js');
const api = new URL(process.env.API_INTERNAL_URL || 'http://127.0.0.1:3001');
const port = Number(process.env.WEB_PORT) || 3000;
const host = process.env.WEB_HOST || '0.0.0.0';

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

function proxy(req, res) {
  const headers = { ...req.headers, 'x-forwarded-for': req.socket.remoteAddress ?? '' };
  delete headers.host;
  const upstream = http.request(
    { hostname: api.hostname, port: api.port, path: req.url, method: req.method, headers },
    (up) => {
      res.writeHead(up.statusCode ?? 502, up.headers);
      up.pipe(res);
    },
  );
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
    res.end('{"error":"api_unavailable"}');
  });
  res.on('close', () => upstream.destroy());
  req.pipe(upstream);
}

http
  .createServer((req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    if (req.url?.startsWith('/api/')) return proxy(req, res);
    handler(req, res, () => {
      res.statusCode = 404;
      res.end('Not found');
    });
  })
  .listen(port, host, () => console.log(`web on http://${host}:${port}`));
