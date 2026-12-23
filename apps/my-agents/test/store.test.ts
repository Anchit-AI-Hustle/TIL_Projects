// The same promises, checked against memory and a real Postgres running db/schema.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { TEMPLATES } from '@til/agent-engine';
import { SAMPLE_NEWS } from '@til/agent-engine/fixtures';
import { MAX_AGENTS, type Store } from '../lib/store.ts';
import { memoryStore } from '../lib/store-memory.ts';
import { postgresStore } from '../lib/store-postgres.ts';

async function postgres(): Promise<Store> {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create function auth.uid() returns uuid language sql as 'select null::uuid';`);
  await db.exec(readFileSync(new URL('../../../db/schema.sql', import.meta.url), 'utf8'));
  return postgresStore(async (sql, params) => (await db.query<Record<string, unknown>>(sql, params as unknown[])).rows);
}

for (const [name, open] of [['memory', async () => memoryStore()], ['postgres', postgres]] as const) {
  test(`${name}: agents are saved whole and stay with their owner`, async () => {
    const store = await open();
    const [me, other] = [randomUUID(), randomUUID()];
    for (const { defaultConfig } of TEMPLATES) {
      const agent = (await store.createAgent(me, defaultConfig))!;
      assert.deepEqual(agent.config, defaultConfig);
      assert.equal(agent.isActive, true);
    }
    const [agent] = await store.listAgents(me);
    assert.equal((await store.listAgents(me)).length, 3);
    assert.deepEqual(await store.listAgents(other), []);
    assert.equal(await store.updateAgent(other, agent!.id, { isActive: false }), null);
    assert.equal(await store.deleteAgent(other, agent!.id), false);

    const config = { ...TEMPLATES[2]!.defaultConfig, name: "Renamed 'agent'" };
    assert.deepEqual((await store.updateAgent(me, agent!.id, { config }))!.config, config);
    const paused = (await store.updateAgent(me, agent!.id, { isActive: false }))!;
    assert.deepEqual([paused.isActive, paused.config.name], [false, "Renamed 'agent'"]);
    assert.equal((await store.activeAgents()).length, 2);
    await store.markRun(agent!.id, new Date('2026-12-23T03:00:00Z'));
    assert.equal((await store.listAgents(me)).find((a) => a.id === agent!.id)!.lastRunAt, '2026-12-23T03:00:00.000Z');
    assert.equal(await store.deleteAgent(me, agent!.id), true);
    assert.equal((await store.listAgents(me)).length, 2);
  });

  test(`${name}: one visitor cannot keep unlimited agents`, async () => {
    const store = await open();
    const me = randomUUID();
    for (let i = 0; i < MAX_AGENTS; i++) assert.ok(await store.createAgent(me, TEMPLATES[0]!.defaultConfig));
    assert.equal(await store.createAgent(me, TEMPLATES[0]!.defaultConfig), null);
    assert.ok(await store.createAgent(randomUUID(), TEMPLATES[0]!.defaultConfig));
  });

  test(`${name}: news round-trips, and samples stay out of scheduled runs`, async () => {
    const store = await open();
    const real = { ...SAMPLE_NEWS[6]!, id: 'real', isSample: false, publishedAt: '2026-12-23T01:00:00.000Z' };
    await store.saveNews([...SAMPLE_NEWS, real]);
    await store.saveNews([{ ...real, headline: 'Corrected' }]);
    assert.deepEqual(await store.recentNews(new Date('2026-12-22T00:00:00Z')), [{ ...real, headline: 'Corrected' }]);
    assert.deepEqual(await store.recentNews(new Date('2026-12-23T02:00:00Z')), []);
  });

  test(`${name}: a story is claimed once per channel, and only a failed send is retried`, async () => {
    const store = await open();
    const me = randomUUID();
    await store.saveNews(SAMPLE_NEWS);
    const agentId = (await store.createAgent(me, TEMPLATES[0]!.defaultConfig))!.id;
    const claim = (storyIds: string[], channel: 'in_app' | 'imessage_rcs' = 'in_app') => {
      const messageId = randomUUID();
      return store.reserve({ messageId, agentId, storyIds, channel, text: 'a\nb', deepLink: 'https://example.com' }, new Date()).then((ok) => (ok ? messageId : null));
    };
    const first = await claim(['rbi-cut', 'fab-subsidy']);
    assert.ok(first);
    assert.equal(await claim(['rbi-cut']), null);
    assert.equal(await claim(['rbi-cut', 'metro-line']), null);
    assert.equal((await store.sentChannels(agentId)).has('metro-line'), false, 'a refused message leaves nothing behind');
    const other = await claim(['rbi-cut'], 'imessage_rcs');
    assert.deepEqual([...(await store.sentChannels(agentId)).get('rbi-cut')!].sort(), ['imessage_rcs', 'in_app']);

    await store.setStatus(other!, 'failed');
    assert.deepEqual((await store.sentChannels(agentId)).get('rbi-cut'), ['in_app']);
    const retry = await claim(['rbi-cut'], 'imessage_rcs');
    assert.ok(retry);
    await store.setStatus(retry!, 'sent');
    const messages = await store.listMessages(me);
    assert.deepEqual(messages.map((m) => [m.messageId, m.status, m.storyIds.length]).sort(), [[first, 'queued', 2], [retry, 'sent', 1]].sort());
    assert.deepEqual(await store.listMessages(randomUUID()), []);
  });
}
