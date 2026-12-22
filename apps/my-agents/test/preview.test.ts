import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '@til/agent-engine';
import { SAMPLE_NEWS } from '@til/agent-engine/fixtures';
import { POST } from '../app/api/agents/preview/route.ts';

const agent = TEMPLATES[0]!.defaultConfig;
const call = async (body: unknown) => {
  const res = await POST(new Request('http://localhost/api/agents/preview', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));
  return { status: res.status, json: await res.json() };
};

test('previews the sample stories by default', async () => {
  const { status, json } = await call({ agent });
  assert.equal(status, 200);
  assert.equal(json.sent, 1);
  assert.equal(json.results.length, SAMPLE_NEWS.length);
  const sent = json.results.find((r: { outcome: string }) => r.outcome === 'send');
  assert.equal(sent.storyId, 'rbi-cut');
  assert.deepEqual(sent.alert.lines, ['[Sample] RBI cuts repo rate by 25 basis points', 'The Reserve Bank of India lowered the repo rate.', 'Breaking · 4 sources']);
  assert.equal(sent.alert.messages[0].button.label, 'Open in Ask ET →');
});

test('scores a story that arrives without one', async () => {
  const { materialityScore: _, ...story } = SAMPLE_NEWS[0]!;
  const { json } = await call({ agent, stories: [story] });
  assert.equal(json.results[0].materialityScore, 85);
  assert.equal(json.results[0].outcome, 'send');
});

test('refuses bad requests without failing', async () => {
  assert.equal((await call('{')).status, 400);
  assert.equal((await call({})).status, 400);
  assert.equal((await call({ agent: { ...agent, channels: [] } })).json.issues[0].path, 'agent.channels');
  assert.equal((await call({ agent, stories: [{ id: 'x' }] })).status, 400);
  assert.equal((await call({ agent, stories: [{ ...SAMPLE_NEWS[0], url: 'javascript:alert(1)' }] })).status, 400);
  assert.equal((await call('x'.repeat(200_001))).status, 413);
});
