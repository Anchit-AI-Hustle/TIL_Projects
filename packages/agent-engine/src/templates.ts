import { AgentTemplate, type RuleNode } from './types.ts';

const term = (value: string): RuleNode => ({ op: 'TERM', value, field: 'any' });
const any = (...values: string[]): RuleNode => ({ op: 'OR', children: values.map(term) });
const none = (...values: string[]): RuleNode => ({ op: 'NOT', child: any(...values) });

export const TEMPLATES: AgentTemplate[] = [
  {
    id: 'rbi-rates',
    description: 'Repo rate decisions, CRR moves and bank margin guidance, without opinion pieces or podcasts.',
    tags: ['Single topic', 'Breaking alert', 'Both channels'],
    defaultConfig: {
      name: 'RBI & Banking Rates Watcher',
      assistantTarget: 'et',
      scope: { type: 'single', topics: ['banking rates'] },
      ruleTree: { op: 'AND', children: [any('repo rate', 'CRR', 'liquidity', 'NIM'), none('opinion', 'podcast')] },
      entityFilters: {
        match: 'any',
        include: [
          { type: 'regulator', name: 'RBI', aliases: ['Reserve Bank of India'] },
          { type: 'company', name: 'HDFC Bank', aliases: [] },
          { type: 'company', name: 'SBI', aliases: ['State Bank of India'] },
        ],
        exclude: [],
      },
      materiality: { minScore: 85, minSources: 2, minMovePercent: null, breakingOnly: true, sentiment: 'any' },
      cadence: { type: 'breaking' },
      channels: ['imessage_rcs', 'in_app'],
    },
  },
  {
    id: 'ai-capex',
    description: 'AI infrastructure, chip fabs and incentive approvals in one morning brief.',
    tags: ['Combined topics', 'Morning brief 8 AM IST', 'iMessage / RCS'],
    defaultConfig: {
      name: 'India AI & Semiconductor Capex',
      assistantTarget: 'et',
      scope: { type: 'combined', topics: ['artificial intelligence', 'semiconductors'] },
      ruleTree: {
        op: 'AND',
        children: [any('capex', 'investment', 'subsidy', 'PLI'), any('fab', 'data centre', 'GPU'), none('rumour', 'opinion')],
      },
      entityFilters: {
        match: 'any',
        include: [
          { type: 'company', name: 'Tata Electronics', aliases: [] },
          { type: 'regulator', name: 'MeitY', aliases: ['Ministry of Electronics and IT'] },
          { type: 'company', name: 'NVIDIA', aliases: [] },
        ],
        exclude: [],
      },
      materiality: { minScore: 70, minSources: 2, minMovePercent: null, breakingOnly: false, sentiment: 'any' },
      cadence: { type: 'digest', at: '08:00', timezone: 'Asia/Kolkata' },
      channels: ['imessage_rcs'],
    },
  },
  {
    id: 'markets-earnings',
    description: 'All of ET Markets, sent only when results, guidance or a regulator order moves a price.',
    tags: ['Full domain', 'Threshold-based'],
    defaultConfig: {
      name: 'Full Markets & Earnings',
      assistantTarget: 'et',
      scope: { type: 'domain', topics: [] },
      ruleTree: { op: 'AND', children: [any('guidance', 'EBITDA', 'earnings', 'SEBI order'), none('intraday tips', 'sponsored')] },
      entityFilters: { match: 'any', include: [], exclude: [] },
      materiality: { minScore: 80, minSources: 2, minMovePercent: 3, breakingOnly: false, sentiment: 'any' },
      cadence: { type: 'threshold' },
      channels: ['imessage_rcs', 'in_app'],
    },
  },
].map((template) => AgentTemplate.parse(template));
