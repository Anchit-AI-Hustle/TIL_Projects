const base = process.env.ET_MARKETS_BASE_URL || 'https://til-projects.anchit-tandon.com';
const routes = [
  '/et-markets-os',
  '/et-markets-os/pitch',
  '/et-markets-os/discovery',
  '/et-markets-os/research',
  '/et-markets-os/portfolio',
  '/et-markets-os/intelligence',
  '/et-markets-os/assets',
  '/et-markets-os/wealth',
];

for (const route of routes) {
  const response = await fetch(new URL(route, base), { redirect: 'follow' });
  if (!response.ok) throw new Error(`${route} returned HTTP ${response.status}`);
  const html = await response.text();
  const expected = route.endsWith('/pitch') ? 'EIGHT WORKING STYLES' : 'id="view"';
  if (!html.includes(expected)) throw new Error(`${route} did not serve the expected page content`);
}

const checks = [
  ['/api/et/health', (data) => data.cache && typeof data.cache.entries === 'number'],
  ['/api/et/screener?tier=Expert&query=ROCE%20%3E%2018', (data) => Array.isArray(data.rows) && data.dataStatus],
  ['/api/et/feed?tier=Godmode&mode=Both&assets=Equities', (data) => data.tier === 'Godmode' && data.mode === 'Both' && Array.isArray(data.stories)],
];
for (const [route, validate] of checks) {
  const response = await fetch(new URL(route, base), { redirect: 'follow' });
  if (!response.ok) throw new Error(`${route} returned HTTP ${response.status}`);
  const data = await response.json();
  if (!data || typeof data !== 'object') throw new Error(`${route} returned an invalid JSON response`);
  if (!validate(data)) throw new Error(`${route} returned an unexpected response shape`);
}

console.log(`Verified ${routes.length} app routes and 3 API endpoints at ${base}`);
