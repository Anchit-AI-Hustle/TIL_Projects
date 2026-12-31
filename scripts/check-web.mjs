// Every page the hub lists must load, and every local file those pages ask for must exist.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebServer, resolveFile } from './serve-web.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { liveOrigin } = JSON.parse(readFileSync(join(root, 'projects.manifest.json'), 'utf8'));
const hub = readFileSync(join(root, 'hub/index.html'), 'utf8');
const links = [...hub.matchAll(/href="(https:[^"]+)"/g)].map((m) => new URL(m[1])).filter((u) => u.origin === liveOrigin).map((u) => u.pathname + u.search);
for (const [, id] of hub.matchAll(/href="#([^"]+)"/g)) if (!hub.includes(`id="${id}"`)) throw new Error(`No section #${id}`);
const server = createWebServer().listen(0);
const origin = `http://localhost:${server.address().port}`;
const problems = [];
let assets = 0;
const localHub = await fetch(origin).then((res) => res.text());
if (!localHub.includes('href="/et-markets-os"')) problems.push('Hub does not link to the local ET Markets OS route');
for (const route of ['/et-markets-os', '/et-markets-os/pitch', '/et-markets-os/app.css', '/et-markets-os/app.js', '/et-markets-os/pitch.css', '/et-markets-os/pitch.js', '/et-markets-os/brand.css', '/et-markets-os/assets/economic-times-mark.jpg', '/et-markets-os/assets/economic-times-wordmark.jpg']) {
  const file = await resolveFile(route);
  const res = await fetch(origin + route, { redirect: 'manual' });
  if (!file || res.status !== 200) problems.push(`${route}: status ${res.status}`);
}
for (const link of links) {
  const file = await resolveFile(new URL(link, origin).pathname);
  const res = await fetch(origin + link, { redirect: 'manual' });
  if (!file || res.status !== 200) { problems.push(`${link}: status ${res.status}`); continue; }
  const html = await res.text();
  for (const [, ref] of html.matchAll(/<(?:script|img|link|source|video)\b[^>]*?\s(?:src|href|poster)="([^"]+)"/g)) {
    const url = new URL(ref, origin + link);
    if (url.origin !== origin || ref.startsWith('data:') || ref.includes("'")) continue;
    assets += 1;
    if (!(await resolveFile(url.pathname)) && /\.\w+$/.test(url.pathname)) problems.push(`${link}: missing ${url.pathname}`);
  }
}
server.close();
console.log(`${links.length} hub links, ${assets} local files checked, ${problems.length} problems`);
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1); }
