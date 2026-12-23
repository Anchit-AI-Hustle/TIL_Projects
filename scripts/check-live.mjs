// Opens every link on the listing page as a visitor would. Needs the internet, so it is not part of CI.
import { readFileSync } from 'node:fs';

const hub = readFileSync(new URL('../hub/index.html', import.meta.url), 'utf8');
const links = [...new Set([...hub.matchAll(/href="(https:[^"]+)"/g)].map((m) => m[1]))];
const results = await Promise.all(links.map(async (url) => {
  try { return [(await fetch(url, { signal: AbortSignal.timeout(20_000) })).status, url]; } catch (e) { return [e.name, url]; }
}));
for (const [status, url] of results) console.log(status, url);
if (results.some(([status]) => status !== 200)) process.exit(1);
