import test, { beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { TEMPLATES, runBatch, type AgentConfig } from '@til/agent-engine';
import { SAMPLE_NEWS } from '@til/agent-engine/fixtures';
import { GET as listAgents, POST as createAgent } from '../app/api/agents/route.ts';
import { DELETE, PUT } from '../app/api/agents/[id]/route.ts';
import { GET as listAlerts } from '../app/api/alerts/route.ts';
import { POST as run } from '../app/api/agents/run/route.ts';
import { makeDeliver } from '../lib/deliver.ts';
import { readEnv } from '../lib/env.ts';
import { isDue } from '../lib/schedule.ts';
import type { StoredAgent } from '../lib/store.ts';
import { makeWriter } from '../lib/writer.ts';

const rbi = TEMPLATES[0]!.defaultConfig;
const capex = TEMPLATES[1]!.defaultConfig;
const request = (body?: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost/api', { method: 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
const json = async (res: Response) => ({ status: res.status, body: res.status === 204 ? null : await res.json() });
const get = (cookie = '') => new Request('http://localhost/api', { headers: { cookie } });
const context = (id: string) => ({ params: Promise.resolve({ id }) });
async function visitorWith(config: AgentConfig) {
  const res = await createAgent(request(config));
  assert.equal(res.status, 201);
  return { cookie: res.headers.get('set-cookie')!.split(';')[0]!, agent: (await res.json()).agent, setCookie: res.headers.get('set-cookie')! };
}

beforeEach(() => {
  delete (globalThis as { __myAgentsStore?: unknown }).__myAgentsStore;
  for (const key of ['CRON_SECRET', 'DELIVERY_MODE', 'MESSAGING_WEBHOOK_URL', 'MESSAGING_WEBHOOK_SECRET', 'DATABASE_URL']) delete process.env[key];
});

test('create, list, edit, pause and delete, for the owner only', async () => {
  const { cookie, agent, setCookie } = await visitorWith(rbi);
  assert.match(setCookie, /HttpOnly; SameSite=Lax/);
  assert.equal('userId' in agent, false);
  assert.equal((await json(await listAgents(get(cookie)))).body.agents.length, 1);
  assert.deepEqual((await json(await listAgents(get()))).body.agents, []);

  const stranger = (await visitorWith(capex)).cookie;
  assert.equal((await PUT(request({ isActive: false }, { cookie: stranger }), context(agent.id))).status, 404);
  assert.equal((await DELETE(request(undefined, { cookie: stranger }), context(agent.id))).status, 404);

  assert.equal((await json(await PUT(request({ config: { ...rbi, name: 'New' } }, { cookie }), context(agent.id)))).body.agent.config.name, 'New');
  assert.equal((await json(await PUT(request({ isActive: false }, { cookie }), context(agent.id)))).body.agent.isActive, false);
  assert.equal((await PUT(request({}, { cookie }), context(agent.id))).status, 400);
  assert.equal((await PUT(request({ isActive: true }, { cookie }), context('not-an-id'))).status, 404);
  assert.equal((await DELETE(request(undefined, { cookie }), context(agent.id))).status, 204);
  assert.deepEqual((await json(await listAgents(get(cookie)))).body.agents, []);
  assert.equal((await createAgent(request({ ...rbi, channels: [] }))).status, 400);
});

test('a visitor run logs simulated alerts once, and explains the rest', async () => {
  const { cookie, agent } = await visitorWith(rbi);
  const first = await json(await run(request({}, { cookie })));
  assert.deepEqual(first.body.runs[0].messages.map((m: { channel: string; status: string }) => [m.channel, m.status]), [['imessage_rcs', 'simulated'], ['in_app', 'simulated']]);
  assert.equal(first.body.runs[0].held.length, SAMPLE_NEWS.length - 1);
  const again = await json(await run(request({ agentId: agent.id }, { cookie })));
  assert.deepEqual(again.body.runs[0].messages, []);
  assert.equal(again.body.runs[0].held.find((h: { storyId: string }) => h.storyId === 'rbi-cut').reason, 'Already sent');
  const { alerts } = (await json(await listAlerts(get(cookie)))).body;
  assert.equal(alerts.length, 2);
  const link = new URL(alerts[0].deepLink).searchParams;
  assert.deepEqual([link.get('tab'), link.get('agent_id'), link.get('story_id')], ['et-assistant', agent.id, 'rbi-cut']);
  assert.equal((await run(request({}))).status, 404);
});

test('a visitor run never leaves the building, even in live mode', async () => {
  Object.assign(process.env, { DELIVERY_MODE: 'live', MESSAGING_WEBHOOK_URL: 'https://example.com/hook', MESSAGING_WEBHOOK_SECRET: 's' });
  const fetched = mock.method(globalThis, 'fetch', async () => new Response());
  const { cookie } = await visitorWith(rbi);
  const { body } = await json(await run(request({}, { cookie })));
  assert.ok(body.runs[0].messages.every((m: { status: string }) => m.status === 'simulated'));
  assert.equal(fetched.mock.callCount(), 0);
  fetched.mock.restore();
});

test('a scheduled run needs the secret, takes real stories and does not repeat itself', async () => {
  const { cookie } = await visitorWith(rbi);
  const stories = [{ ...SAMPLE_NEWS[0]!, id: 'live-1', headline: 'RBI cuts repo rate', isSample: false, publishedAt: new Date(Date.now() + 1000).toISOString() },
    { ...SAMPLE_NEWS[0]!, id: 'before-signup', headline: 'RBI holds repo rate', isSample: false, publishedAt: new Date(Date.now() - 3_600_000).toISOString() }];
  assert.equal((await run(request({ stories }, { authorization: 'Bearer undefined' }))).status, 401);
  process.env.CRON_SECRET = 'secret';
  assert.equal((await run(request({ stories }, { authorization: 'Bearer wrong' }))).status, 401);
  assert.equal((await run(request({ stories }, { authorization: '', cookie }))).status, 401);
  const authorization = 'Bearer secret';
  assert.deepEqual((await json(await run(request({ stories }, { authorization })))).body, { checked: 2, agents: 1, messages: 2, failedAgents: 0 });
  assert.equal((await json(await run(request({ stories }, { authorization })))).body.messages, 0);
  assert.deepEqual((await json(await listAlerts(get(cookie)))).body.alerts.map((a: { storyIds: string[] }) => a.storyIds), [['live-1'], ['live-1']]);
});

test('a brief is due once a day at its own local time, however late the scheduler is', () => {
  const agent = (createdAt: string, lastRunAt: string | null = null) => ({ config: capex, createdAt, lastRunAt }) as StoredAgent;
  // 08:00 in Kolkata is 02:30 UTC.
  assert.equal(isDue(agent('2026-12-22T10:00:00Z'), new Date('2026-12-23T02:29:00Z')), false);
  assert.equal(isDue(agent('2026-12-22T10:00:00Z'), new Date('2026-12-23T02:30:00Z')), true);
  assert.equal(isDue(agent('2026-12-20T10:00:00Z', '2026-12-23T02:30:00Z'), new Date('2026-12-23T09:00:00Z')), false);
  assert.equal(isDue(agent('2026-12-20T10:00:00Z', '2026-12-22T02:30:00Z'), new Date('2026-12-23T19:00:00Z')), true);
  assert.equal(isDue(agent('2026-12-23T03:00:00Z'), new Date('2026-12-23T12:00:00Z')), false);
  assert.equal(isDue({ config: rbi } as StoredAgent, new Date()), true);
});

test('live delivery signs the message and reports a failed webhook', async () => {
  const env = readEnv({ DELIVERY_MODE: 'live', MESSAGING_WEBHOOK_URL: 'https://example.com/hook', MESSAGING_WEBHOOK_SECRET: 'key' });
  const agent = { id: 'a', userId: 'u', config: rbi } as StoredAgent;
  const [rcs, inApp] = (await runBatch(agent, [SAMPLE_NEWS[0]!], { baseUrl: env.ASSISTANT_BASE_URL })).outgoing;
  let status = 200;
  const fetched = mock.method(globalThis, 'fetch', async () => new Response(null, { status }));
  const deliver = makeDeliver(env);
  assert.equal(await deliver(agent, 'm', rcs!, false), 'sent');
  const init = fetched.mock.calls[0]!.arguments[1] as { body: string; headers: Record<string, string> };
  assert.equal(init.headers['x-signature'], `sha256=${createHmac('sha256', 'key').update(init.body).digest('hex')}`);
  assert.equal(await deliver(agent, 'm', inApp!, false), 'sent');
  assert.equal(fetched.mock.callCount(), 1);
  status = 500;
  assert.equal(await deliver(agent, 'm', rcs!, false), 'failed');
  fetched.mock.restore();
});

test('a written alert is used when it is true, and replaced when it is not', async () => {
  const story = SAMPLE_NEWS[0]!;
  const reply = (lines: string[], stop_reason = 'end_turn') => ({ messages: { create: async () => ({ stop_reason, content: [{ type: 'text', text: JSON.stringify({ lines }) }] }) as never } });
  const lines = async (client: ReturnType<typeof reply>) => (await runBatch({ id: 'a', config: rbi }, [story], { baseUrl: 'https://example.com', writer: makeWriter('k', 'm', client) })).outgoing[0]!.lines;
  const good = ['[Sample] RBI cuts repo rate by 25 basis points', 'Liquidity stance stays unchanged.'];
  assert.deepEqual(await lines(reply(good)), good);
  const own = (await runBatch({ id: 'a', config: rbi }, [story], { baseUrl: 'https://example.com' })).outgoing[0]!.lines;
  assert.deepEqual(await lines(reply(['[Sample] RBI cuts repo rate by 50 basis points', 'Liquidity stance stays unchanged.'])), own);
  assert.deepEqual(await lines(reply(good, 'refusal')), own);
});
