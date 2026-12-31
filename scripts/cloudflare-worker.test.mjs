import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../et-markets-os/worker.js';

class MemoryKV {
  values = new Map();
  async get(key) { return this.values.get(key) ?? null; }
  async put(key, value) { this.values.set(key, value); }
}

async function call(env, path, { method = 'GET', cookie, body } = {}) {
  const headers = new Headers();
  if (cookie) headers.set('cookie', cookie);
  if (body !== undefined) headers.set('content-type', 'application/json');
  const request = new Request(`https://example.test${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return worker.fetch(request, env);
}

test('Cloudflare API persists profile and alerts in a browser-scoped KV session', async () => {
  const env = { STATE: new MemoryKV(), ASSETS: { fetch: async () => new Response('asset') } };
  const initial = await call(env, '/api/et/user/profile');
  assert.equal(initial.status, 200);
  const cookie = initial.headers.get('set-cookie').split(';')[0];
  assert.equal((await initial.json()).tier, 'Amateur');

  const updated = await call(env, '/api/et/user/profile', { method: 'POST', cookie, body: { tier: 'Godmode', mode: 'Trader' } });
  const profile = await updated.json();
  assert.equal(profile.tier, 'Godmode');
  assert.equal(profile.mode, 'Trader');

  const created = await call(env, '/api/et/alerts', { method: 'POST', cookie, body: { type: 'price', symbol: 'TCS', condition: 'above', threshold: 3300 } });
  assert.equal(created.status, 201);
  const listed = await call(env, '/api/et/alerts', { cookie });
  assert.equal((await listed.json()).alerts.length, 1);

  const isolated = await call(env, '/api/et/user/profile');
  assert.equal((await isolated.json()).tier, 'Amateur');
});

test('Cloudflare API validates inputs and applies screener filters', async () => {
  const env = { STATE: new MemoryKV(), ASSETS: { fetch: async () => new Response('asset') } };
  const filtered = await call(env, '/api/et/screener?query=PE%20%3C%2025%20ROCE%20%3E%2018');
  const data = await filtered.json();
  assert.equal(data.dataStatus, 'fallback-sample');
  assert.ok(data.rows.every((row) => row.pe < 25 && row.roce > 18));

  const invalid = await call(env, '/api/et/user/profile', { method: 'POST', body: { tier: 'Master' } });
  assert.equal(invalid.status, 400);
});

test('all experience tiers and pillar routes are accepted', async () => {
  const env = {
    STATE: new MemoryKV(),
    ASSETS: { fetch: async (request) => new Response(new URL(request.url).pathname) },
  };
  const tiers = ['Explorer', 'Beginner', 'Amateur', 'Intermediate', 'Advanced', 'Pro', 'Expert', 'Godmode'];
  for (const tier of tiers) {
    const response = await call(env, '/api/et/user/profile', { method: 'POST', body: { tier } });
    assert.equal(response.status, 200, `${tier} should be accepted`);
    assert.equal((await response.json()).tier, tier);
    const feedResponse = await call(env, `/api/et/feed?tier=${tier}&mode=Both`);
    const feed = await feedResponse.json();
    assert.equal(feed.tier, tier);
    assert.equal(feed.mode, 'Both');
    assert.ok(feed.stories[0].summary.length > 0, `${tier} should receive tier-framed feed copy`);
  }

  for (const route of ['discovery', 'research', 'portfolio', 'intelligence', 'assets', 'wealth']) {
    const response = await call(env, `/et-markets-os/${route}`);
    assert.equal(response.status, 200, `${route} should resolve`);
    assert.equal(await response.text(), '/et-markets-os/');
  }
});
