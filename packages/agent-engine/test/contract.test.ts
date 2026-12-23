import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentConfig, MAX_RULE_DEPTH, MAX_RULE_NODES, STAGES, TEMPLATES, type RuleNode } from '../src/index.ts';
import { EXPECTED, SAMPLE_NEWS } from '../src/fixtures.ts';

const base = TEMPLATES[0]!.defaultConfig;
const accepts = (patch: object) => AgentConfig.safeParse({ ...base, ...patch }).success;
const leaf: RuleNode = { op: 'TERM', value: 'x', field: 'any' };
const nest = (levels: number): RuleNode => (levels <= 1 ? leaf : { op: 'NOT', child: nest(levels - 1) });

test('the three requested templates ship with their requested tags', () => {
  assert.deepEqual(TEMPLATES.map((t) => [t.defaultConfig.name, t.tags]), [
    ['RBI & Banking Rates Watcher', ['Single topic', 'Breaking alert', 'Both channels']],
    ['India AI & Semiconductor Capex', ['Combined topics', 'Morning brief 8 AM IST', 'iMessage / RCS']],
    ['Full Markets & Earnings', ['Full domain', 'Threshold-based']],
  ]);
});

test('rule trees nest up to the limit and no further', () => {
  assert.ok(accepts({ ruleTree: nest(MAX_RULE_DEPTH) }));
  assert.ok(!accepts({ ruleTree: nest(MAX_RULE_DEPTH + 1) }));
  assert.ok(!accepts({ ruleTree: nest(5000) }), 'a hostile tree is refused, not a stack overflow');
  assert.ok(!accepts({ ruleTree: { op: 'OR', children: Array(MAX_RULE_NODES).fill(leaf) } }));
  assert.ok(!accepts({ ruleTree: { op: 'AND', children: [] } }));
});

test('scope, cadence and channel mistakes are refused', () => {
  assert.ok(!accepts({ scope: { type: 'combined', topics: ['only one'] } }));
  assert.ok(!accepts({ scope: { type: 'domain', topics: ['extra'] } }));
  assert.ok(!accepts({ cadence: { type: 'digest', at: '25:00', timezone: 'Asia/Kolkata' } }));
  assert.ok(!accepts({ cadence: { type: 'digest', at: '08:00', timezone: 'Mars/Base' } }));
  assert.ok(!accepts({ channels: [] }));
  assert.ok(!accepts({ channels: ['in_app', 'in_app'] }));
});

test('every template and story pair has an expected outcome for Step 2', () => {
  const ids = SAMPLE_NEWS.map((n) => n.id).sort();
  assert.deepEqual(Object.keys(EXPECTED).sort(), TEMPLATES.map((t) => t.id).sort());
  for (const [template, outcomes] of Object.entries(EXPECTED)) {
    assert.deepEqual(Object.keys(outcomes).sort(), ids, template);
    assert.ok(Object.values(outcomes).includes('send'), `${template} must alert on something`);
  }
  const used = new Set(Object.values(EXPECTED).flatMap((o) => Object.values(o)));
  // These two depend on earlier sends or competing stories; engine.test.ts and batch.test.ts cover them.
  for (const stage of STAGES) if (stage !== 'duplicate' && stage !== 'brief') assert.ok(used.has(stage), `no story is stopped at ${stage}`);
});

test('sample stories cannot be mistaken for real news', () => {
  for (const n of SAMPLE_NEWS) {
    assert.ok(n.isSample && n.headline.startsWith('[Sample]'));
    assert.equal(new URL(n.url).hostname, 'example.com');
  }
});
