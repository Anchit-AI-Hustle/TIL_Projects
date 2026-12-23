import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, matchesRule, type RuleNode } from '@til/agent-engine';
import { SAMPLE_NEWS } from '@til/agent-engine/fixtures';
import { toGroup, toRule } from '../lib/rule-view.ts';

test('template rules survive the builder unchanged', () => {
  for (const { defaultConfig } of TEMPLATES) assert.deepEqual(toRule(toGroup(defaultConfig.ruleTree)), defaultConfig.ruleTree);
});

test('any rule keeps its meaning in the builder', () => {
  const T = (value: string): RuleNode => ({ op: 'TERM', value, field: 'any' });
  const not = (child: RuleNode): RuleNode => ({ op: 'NOT', child });
  const rules = [T('RBI'), not(T('RBI')), not(not(T('RBI'))), not(not(not({ op: 'AND', children: [T('RBI'), T('repo rate')] }))),
    not({ op: 'AND', children: [T('RBI'), not({ op: 'OR', children: [T('opinion'), T('guidance')] })] })];
  for (const rule of rules) for (const story of SAMPLE_NEWS) assert.equal(matchesRule(toRule(toGroup(rule)), story), matchesRule(rule, story));
});
