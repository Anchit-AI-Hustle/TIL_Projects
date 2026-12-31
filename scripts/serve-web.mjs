// Serves web/ with the clean URLs the live site uses, and the hub at /.
// Portfolio pages that were not imported redirect to the live site.
import { createServer, request as httpRequest } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { liveOrigin } = JSON.parse(readFileSync(join(root, 'projects.manifest.json'), 'utf8'));
const web = join(root, 'web');
const hub = join(root, 'hub');
const etMarkets = join(root, 'et-markets-os', 'frontend');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

export async function resolveFile(pathname) {
  let path;
  try { path = decodeURIComponent(pathname); } catch { return null; }
  if (path === '/et-markets-os' || path === '/et-markets-os/') return join(etMarkets, 'index.html');
  if (path === '/et-markets-os/pitch' || path === '/et-markets-os/pitch/') return join(etMarkets, 'pitch.html');
  if (path.startsWith('/et-markets-os/')) {
    const relative = path.slice('/et-markets-os/'.length);
    const base = normalize(join(etMarkets, relative));
    if (base.startsWith(etMarkets + sep)) {
      for (const file of [base, `${base}.html`, join(base, 'index.html')]) {
        if (await stat(file).then((s) => s.isFile(), () => false)) return file;
      }
    }
    return null;
  }
  for (const dir of [hub, web]) {
    const base = normalize(join(dir, path));
    if (base !== join(dir, '/') && !base.startsWith(dir + sep)) continue;
    for (const file of [base, `${base}.html`, join(base, 'index.html')]) {
      if (await stat(file).then((s) => s.isFile(), () => false)) return file;
    }
  }
  return null;
}

export const createWebServer = () => createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/et/')) {
    const upstream = httpRequest({ hostname: '127.0.0.1', port: 8001, path: req.url, method: req.method, headers: req.headers }, (apiResponse) => {
      res.writeHead(apiResponse.statusCode ?? 502, apiResponse.headers);
      apiResponse.pipe(res);
    });
    upstream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(503, { 'content-type': 'application/json' });
        res.end('{"error":"ET Markets OS API is not running. Start it with npm run et:api."}');
      }
    });
    req.pipe(upstream);
    return;
  }
  const file = await resolveFile(url.pathname);
  if (file) {
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    // The hub links to the live site; locally its links open the copies in web/.
    if (file === join(hub, 'index.html')) return res.end((await readFile(file, 'utf8'))
      .replaceAll(`href="${liveOrigin}/`, 'href="/')
      .replace('href="/">Portfolio', `href="${liveOrigin}/">Portfolio`)
      .replace('href="https://github.com/Anchit-AI-Hustle/TIL_Projects/tree/main/et-markets-os"', 'href="/et-markets-os"'));
    return res.end(await readFile(file));
  }
  if (/\/api\//.test(url.pathname)) {
    res.writeHead(503, { 'content-type': 'application/json' });
    return res.end('{"error":"The Times news backend is not running locally."}');
  }
  if (!extname(url.pathname)) {
    res.writeHead(302, { location: liveOrigin + url.pathname + url.search });
    return res.end();
  }
  res.writeHead(404).end('Not found');
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8080);
  createWebServer().listen(port, () => console.log(`Times pages on http://localhost:${port}`));
}
