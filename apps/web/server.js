// Production web server: serves the SvelteKit build and passes /api/* through to the API
// (same origin, so SSE needs no CORS). Streams in both directions; closes the upstream
// request when the browser disconnects, so open SSE streams are counted correctly.
import http from 'node:http';
import zlib from 'node:zlib';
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

// Files in static/ keep their names when they change, so they are cached for a day and checked
// again after that (the build's own files under /_app/immutable are cached for a year by SvelteKit).
const STATIC = /^\/(fonts|img|icons|brands|assets)\/|^\/(favicon\.ico|fresh-start\.js)$/;

function cacheStatic(res) {
  const { writeHead } = res;
  res.setHeader('cache-control', 'public, max-age=86400');
  // A missing file must not be remembered as missing for a day.
  res.writeHead = (status, ...rest) => {
    if (status >= 400) res.removeHeader('cache-control');
    return writeHead.call(res, status, ...rest);
  };
}

/** Compresses pages rendered on request (the guest, counter and cashier pages). Prerendered pages
 *  and build files are already stored compressed; API answers are a few hundred bytes. */
function compressHtml(req, res) {
  const accept = String(req.headers['accept-encoding'] ?? '');
  const encoding = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
  if (!encoding || req.method === 'HEAD') return;
  const { writeHead, write, end } = res;
  let decided = false;
  let zip = null;
  const decide = () => {
    if (decided) return;
    decided = true;
    const html = String(res.getHeader('content-type') ?? '').startsWith('text/html');
    if (!html || res.getHeader('content-encoding') || res.statusCode < 200 || res.statusCode === 204 || res.statusCode === 304) return;
    res.removeHeader('content-length');
    res.setHeader('content-encoding', encoding);
    res.setHeader('vary', 'Accept-Encoding');
    zip =
      encoding === 'br'
        ? zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
        : zlib.createGzip();
    zip.on('data', (chunk) => write.call(res, chunk));
    zip.on('end', () => end.call(res));
  };
  res.writeHead = (status, ...rest) => {
    res.statusCode = status;
    const headers = rest.find((x) => x && typeof x === 'object');
    for (const [k, v] of Array.isArray(headers) ? headers : Object.entries(headers ?? {})) res.setHeader(k, v);
    decide();
    return writeHead.call(res, res.statusCode);
  };
  res.write = (chunk, enc, cb) => {
    decide();
    if (!zip) return write.call(res, chunk, enc, cb);
    // Always report "keep going": the caller waits for `drain` on `res`, which the
    // compressor never fires. Pages are small, so buffering them here is fine.
    zip.write(chunk, typeof enc === 'string' ? enc : undefined);
    return true;
  };
  res.end = (chunk, enc, cb) => {
    decide();
    if (!zip) return end.call(res, chunk, enc, cb);
    if (chunk && typeof chunk !== 'function') zip.write(chunk, typeof enc === 'string' ? enc : undefined);
    zip.end();
    return res;
  };
}

http
  .createServer((req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    if (req.url?.startsWith('/api/')) return proxy(req, res);
    if (STATIC.test(req.url ?? '')) cacheStatic(res);
    else compressHtml(req, res);
    handler(req, res, () => {
      res.statusCode = 404;
      res.end('Not found');
    });
  })
  .listen(port, host, () => console.log(`web on http://${host}:${port}`));
