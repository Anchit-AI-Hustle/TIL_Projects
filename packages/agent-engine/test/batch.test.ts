import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, runBatch, type AgentConfig, type NewsItem } from '../src/index.ts';
import { SAMPLE_NEWS } from '../src/fixtures.ts';

const baseUrl = 'https://example.com/desk';
const base = SAMPLE_NEWS.find((n) => n.id === 'fab-subsidy')!;
const digest = TEMPLATES.find((t) => t.id === 'ai-capex')!.defaultConfig;
const stories = (...scores: number[]): NewsItem[] => scores.map((materialityScore, i) => ({ ...base, id: `s${i}`, headline: `[Sample] Chip fab subsidy ${i}`, materialityScore }));
const run = (config: AgentConfig, items: NewsItem[], extra = {}) => runBatch({ id: 'a', config }, items, { baseUrl, ...extra });

test('a scheduled agent sends one brief with the three biggest stories, biggest first', async () => {
  const { outgoing, results } = await run(digest, stories(80, 95, 72, 90));
  assert.equal(outgoing.length, 1);
  assert.deepEqual(outgoing[0]!.storyIds, ['s1', 's3', 's0']);
  assert.deepEqual(outgoing[0]!.lines, ['[Sample] Chip fab subsidy 1', '[Sample] Chip fab subsidy 3', '[Sample] Chip fab subsidy 0']);
  assert.equal(new URL(outgoing[0]!.deepLink).searchParams.get('story_id'), 's1');
  const left = results.find((r) => r.item.id === 's2')!.result;
  assert.equal(left.outcome === 'suppress' && left.stage, 'brief');
});

test('a brief of one story is a normal alert, and no story means no message', async () => {
  assert.equal((await run(digest, stories(80))).outgoing[0]!.lines.length, 3);
  assert.deepEqual((await run(digest, stories(10, 20))).outgoing, []);
});

test('an instant agent sends each story by itself', async () => {
  const { outgoing } = await run({ ...digest, cadence: { type: 'threshold' } }, stories(80, 90));
  assert.deepEqual(outgoing.map((o) => o.storyIds), [['s0'], ['s1']]);
});

test('each channel gets only the stories it has not carried', async () => {
  const config: AgentConfig = { ...digest, channels: ['imessage_rcs', 'in_app'] };
  const sent = new Map([['s0', ['in_app' as const]], ['s1', ['in_app' as const, 'imessage_rcs' as const]]]);
  const { outgoing } = await run(config, stories(90, 85, 80), { sent });
  assert.deepEqual(outgoing.map((o) => [o.channel, o.storyIds]), [['imessage_rcs', ['s0', 's2']], ['in_app', ['s2']]]);
  assert.equal(outgoing[1]!.lines.length, 3);
});

test('the writer is not called for a brief', async () => {
  let calls = 0;
  const writer = async () => { calls += 1; return []; };
  await run(digest, stories(80, 90), { writer });
  assert.equal(calls, 0);
  await run(digest, stories(80), { writer });
  assert.equal(calls, 1);
});
