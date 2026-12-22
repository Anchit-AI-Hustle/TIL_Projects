import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSISTANTS, ASSISTANT_INFO, NewsItem, TEMPLATES, buildDeepLink, evaluate, extractSummary, matchesRule,
  runAgent, scoreMateriality, summarise, summaryProblems, type AgentConfig, type RuleNode,
} from '../src/index.ts';
import { EXPECTED, SAMPLE_NEWS } from '../src/fixtures.ts';

const baseUrl = 'https://example.com/desk?ref=1';
const story = (id: string) => SAMPLE_NEWS.find((n) => n.id === id)!;
const config = (id: string) => TEMPLATES.find((t) => t.id === id)!.defaultConfig;
const T = (value: string, field: 'any' | 'headline' = 'any'): RuleNode => ({ op: 'TERM', value, field });
const text = (headline: string, body = '') => ({ headline, body });

for (const template of TEMPLATES) {
  test(`${template.id}: every sample story ends where expected`, () => {
    const actual = Object.fromEntries(SAMPLE_NEWS.map((n) => {
      const d = evaluate(template.defaultConfig, n);
      return [n.id, d.outcome === 'send' ? 'send' : d.stage];
    }));
    assert.deepEqual(actual, { ...EXPECTED[template.id] });
  });
}

test('AND, OR and NOT nest', () => {
  const rule: RuleNode = { op: 'AND', children: [{ op: 'OR', children: [T('tax'), T('duty')] }, { op: 'NOT', child: { op: 'AND', children: [T('gold'), T('rumour')] } }] };
  assert.ok(matchesRule(rule, text('Duty on gold raised')));
  assert.ok(matchesRule(rule, text('Tax rumour')));
  assert.ok(!matchesRule(rule, text('Gold duty rumour')));
  assert.ok(!matchesRule(rule, text('Gold price rises')));
});

test('terms match whole words, plurals, punctuation and other scripts', () => {
  assert.ok(!matchesRule(T('NIM'), text('Minimum balance changed')));
  assert.ok(matchesRule(T('podcast'), text('New podcasts this week')));
  assert.ok(matchesRule(T('C++ (beta)'), text('Uses C++ (beta) now')));
  assert.ok(matchesRule(T('repo rate'), text('REPO\n  RATE cut')));
  assert.ok(matchesRule(T('रेपो रेट'), text('आरबीआई ने रेपो रेट घटाया')));
  assert.ok(!matchesRule(T('repo', 'headline'), text('Bank news', 'The repo rate fell')));
});

const withFilters = (patch: Partial<AgentConfig['entityFilters']>): AgentConfig =>
  ({ ...config('rbi-rates'), entityFilters: { ...config('rbi-rates').entityFilters, ...patch } });
const stageOf = (c: AgentConfig, id = 'rbi-cut') => { const d = evaluate(c, story(id)); return d.outcome === 'send' ? 'send' : d.stage; };

test('entity filters: any, all, aliases and exclusions', () => {
  const rbi = { type: 'regulator', name: 'Central bank', aliases: ['Reserve Bank of India'] } as const;
  const sbi = { type: 'company', name: 'SBI', aliases: [] } as const;
  const as = (e: typeof rbi | typeof sbi) => ({ ...e, aliases: [...e.aliases] });
  assert.equal(stageOf(withFilters({ match: 'any', include: [as(rbi), as(sbi)] })), 'send');
  assert.equal(stageOf(withFilters({ match: 'all', include: [as(rbi), as(sbi)] })), 'entities');
  assert.equal(stageOf(withFilters({ include: [], exclude: [as(rbi)] })), 'entities');
});

test('each materiality condition can stop a story by itself, and the limit itself passes', () => {
  const open = { minScore: 0, minSources: 1, minMovePercent: null, breakingOnly: false, sentiment: 'any' } as const;
  const gate = (patch: Partial<AgentConfig['materiality']>) => stageOf({ ...config('markets-earnings'), materiality: { ...open, ...patch } }, 'guidance-cut');
  assert.equal(gate({}), 'send');
  for (const pass of [{ minScore: 88 }, { minSources: 3 }, { minMovePercent: 7.4 }, { sentiment: 'negative' as const }]) assert.equal(gate(pass), 'send');
  for (const stop of [{ minScore: 89 }, { minSources: 4 }, { minMovePercent: 7.5 }, { sentiment: 'positive' as const }, { breakingOnly: true }]) assert.equal(gate(stop), 'materiality');
  const noMove = evaluate({ ...config('rbi-rates'), materiality: { ...open, minMovePercent: 1 } }, story('rbi-cut'));
  assert.deepEqual(noMove, { outcome: 'suppress', stage: 'materiality', reason: 'No price move reported' });
});

test('a story goes only to channels that have not had it', async () => {
  const agent = { id: 'a1', config: config('rbi-rates') };
  const partial = await runAgent(agent, story('rbi-cut'), { baseUrl, alreadySent: ['in_app'] });
  assert.ok(partial.outcome === 'send');
  assert.deepEqual(partial.alert.messages.map((m) => m.channel), ['imessage_rcs']);
  const done = await runAgent(agent, story('rbi-cut'), { baseUrl, alreadySent: ['in_app', 'imessage_rcs'] });
  assert.ok(done.outcome === 'suppress' && done.stage === 'duplicate');
});

test('scores rise with evidence and stay between 0 and 100', () => {
  const score = (sourceCount: number, movePercent: number | null, isBreaking: boolean) => scoreMateriality({ sourceCount, movePercent, isBreaking });
  assert.equal(score(1, null, false), 40);
  assert.equal(score(3, -4, false), 72);
  assert.equal(score(50, -90, true), 100);
});

test('alerts are always 2 to 3 lines and pass their own fact check', () => {
  for (const n of [...SAMPLE_NEWS, { ...story('rbi-cut'), body: '' }, { ...story('rbi-cut'), headline: `[Sample] ${'word '.repeat(80)}`, body: 'long '.repeat(200) }]) {
    assert.deepEqual(summaryProblems(extractSummary(n), n), [], n.headline.slice(0, 40));
  }
  const n = { ...story('rbi-cut'), body: 'Mr. Rao paid Rs. 5.5 lakh. The rest is private.' };
  assert.equal(extractSummary(n)[1], 'Mr. Rao paid Rs. 5.5 lakh.');
});

test('a written alert with invented facts, wrong length or no sample label is replaced', async () => {
  const n = story('rbi-cut');
  const good = ['[Sample] RBI lowers repo rate by 25 basis points', 'Liquidity stance unchanged.'];
  assert.deepEqual(await summarise(n, async () => good), good);
  const bad: [string[], RegExp][] = [
    [[good[0]!, 'The repo rate fell 50 basis points.'], /^The figure 50 is not/],
    [[good[0]!, 'The move helps three lenders.'], /^"three" is not/],
    [[good[0]!, 'Infosys gained.'], /^"Infosys" is not/],
    [[good[0]!], /^Has 1 lines/],
    [[...good, 'Liquidity.', 'Liquidity.'], /^Has 4 lines/],
    [[good[0]!, 'repo rate\nliquidity'], /^A line is empty, broken/],
    [['RBI cuts repo rate', good[1]!], /not labelled/],
  ];
  for (const [lines, reason] of bad) {
    const problems = summaryProblems(lines, n);
    assert.equal(problems.length, 1, problems.join(' / '));
    assert.match(problems[0]!, reason);
    assert.deepEqual(await summarise(n, async () => lines), extractSummary(n));
  }
  assert.deepEqual(await summarise(n, async () => { throw new Error('down'); }), extractSummary(n));
});

test('deep links carry the agent, the story and the question to the right assistant', () => {
  for (const assistant of ASSISTANTS) {
    const url = new URL(buildDeepLink(baseUrl, assistant, 'agent&1', { id: 's/1?', headline: 'A & B #1' }));
    assert.equal(url.searchParams.get('tab'), ASSISTANT_INFO[assistant].tab);
    assert.equal(url.searchParams.get('agent_id'), 'agent&1');
    assert.equal(url.searchParams.get('story_id'), 's/1?');
    assert.ok(url.searchParams.get('prompt')!.endsWith('A & B #1'));
    assert.equal(url.searchParams.get('ref'), '1');
  }
});

test('the assistant tabs exist in the plan desk', async () => {
  const { readFile } = await import('node:fs/promises');
  const desk = await readFile(new URL('../../../web/et-telecalling.html', import.meta.url), 'utf8');
  for (const { tab } of Object.values(ASSISTANT_INFO)) assert.ok(desk.includes(`'${tab}'`), tab);
});

test('a matching story is evaluated quickly even with the largest story and rule', () => {
  const item = NewsItem.parse({ ...story('rbi-cut'), body: 'repo rat '.repeat(2000) });
  const rule: RuleNode = { op: 'OR', children: Array.from({ length: 39 }, (_, i) => T(`missing ${i}`)) };
  const start = performance.now();
  assert.ok(!matchesRule(rule, item));
  assert.ok(performance.now() - start < 1000);
});
