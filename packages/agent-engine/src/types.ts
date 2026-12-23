// The contract every module shares: builder, API, database, engine and channels.
import { z } from 'zod';

export const ASSISTANTS = ['et', 'toi', 'health', 'marathon'] as const;
export const CHANNELS = ['imessage_rcs', 'in_app'] as const;
export const ENTITY_TYPES = ['company', 'regulator', 'ticker', 'person', 'sector'] as const;
export const SENTIMENTS = ['positive', 'negative', 'neutral'] as const;

/** Limits that keep a hand-written or hostile rule tree cheap to evaluate. */
export const MAX_RULE_DEPTH = 5;
export const MAX_RULE_NODES = 40;

export type RuleNode =
  | { op: 'AND' | 'OR'; children: RuleNode[] }
  | { op: 'NOT'; child: RuleNode }
  | { op: 'TERM'; value: string; field: 'any' | 'headline' };

export function measureRule(node: unknown): { depth: number; nodes: number } {
  let depth = 0;
  let nodes = 0;
  const stack: [unknown, number][] = [[node, 1]];
  while (stack.length && nodes <= MAX_RULE_NODES) {
    const [current, level] = stack.pop()!;
    nodes += 1;
    depth = Math.max(depth, level);
    if (!current || typeof current !== 'object') continue;
    const { children, child } = current as { children?: unknown; child?: unknown };
    if (Array.isArray(children)) for (const c of children) stack.push([c, level + 1]);
    if (child !== undefined) stack.push([child, level + 1]);
  }
  return { depth, nodes };
}

const RuleNodeSchema: z.ZodType<RuleNode> = z.lazy(() =>
  z.discriminatedUnion('op', [
    z.object({ op: z.enum(['AND', 'OR']), children: z.array(RuleNodeSchema).min(1) }),
    z.object({ op: z.literal('NOT'), child: RuleNodeSchema }),
    z.object({ op: z.literal('TERM'), value: z.string().trim().min(1).max(80), field: z.enum(['any', 'headline']) }),
  ]),
);

/** Size is checked before the recursive parse, so an oversized tree is never walked. */
export const RuleTree = z
  .unknown()
  .superRefine((value, ctx) => {
    const { depth, nodes } = measureRule(value);
    if (depth > MAX_RULE_DEPTH) ctx.addIssue({ code: 'custom', message: `Rules can nest ${MAX_RULE_DEPTH} levels at most` });
    else if (nodes > MAX_RULE_NODES) ctx.addIssue({ code: 'custom', message: `Rules can have ${MAX_RULE_NODES} parts at most` });
  })
  .pipe(RuleNodeSchema);

export const Entity = z.object({
  type: z.enum(ENTITY_TYPES),
  name: z.string().trim().min(1).max(80),
  aliases: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
});

export const EntityFilters = z.object({
  match: z.enum(['any', 'all']),
  include: z.array(Entity).max(20),
  exclude: z.array(Entity).max(20),
});

/** Every condition that is set must pass before anything is sent. null means "not set". */
export const Materiality = z.object({
  minScore: z.number().int().min(0).max(100),
  minSources: z.number().int().min(1).max(10),
  minMovePercent: z.number().positive().max(100).nullable(),
  breakingOnly: z.boolean(),
  sentiment: z.enum(['any', ...SENTIMENTS]),
});

const timezone = z.string().refine((tz) => {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
}, 'Unknown time zone');

export const Cadence = z.discriminatedUnion('type', [
  z.object({ type: z.literal('breaking') }),
  z.object({ type: z.literal('threshold') }),
  z.object({ type: z.literal('digest'), at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), timezone }),
]);

const topics = z.array(z.string().trim().min(1).max(80));
export const Scope = z.discriminatedUnion('type', [
  z.object({ type: z.literal('single'), topics: topics.length(1) }),
  z.object({ type: z.literal('combined'), topics: topics.min(2).max(8) }),
  z.object({ type: z.literal('domain'), topics: topics.length(0) }),
]);

export const AgentConfig = z.object({
  name: z.string().trim().min(1).max(90),
  assistantTarget: z.enum(ASSISTANTS),
  scope: Scope,
  ruleTree: RuleTree,
  entityFilters: EntityFilters,
  materiality: Materiality,
  cadence: Cadence,
  channels: z.array(z.enum(CHANNELS)).min(1).max(CHANNELS.length)
    .refine((c) => new Set(c).size === c.length, 'Each channel can be listed once'),
});

export const AgentTemplate = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  description: z.string().min(1),
  tags: z.array(z.string()).min(1),
  defaultConfig: AgentConfig,
});

export const NewsItem = z.object({
  id: z.string().min(1),
  source: z.enum(ASSISTANTS),
  headline: z.string().min(1),
  body: z.string(),
  topics: z.array(z.string()),
  entities: z.array(z.string()),
  publishedAt: z.iso.datetime(),
  url: z.url({ protocol: /^https$/ }),
  materialityScore: z.number().int().min(0).max(100),
  sourceCount: z.number().int().min(1),
  movePercent: z.number().nullable(),
  isBreaking: z.boolean(),
  sentiment: z.enum(SENTIMENTS),
  isSample: z.boolean(),
});

/** Pipeline order. An item that is not sent names the first stage that stopped it. */
export const STAGES = ['scope', 'rules', 'entities', 'materiality', 'duplicate', 'brief'] as const;
export type Stage = (typeof STAGES)[number];
export type Decision = { outcome: 'send' } | { outcome: 'suppress'; stage: Stage; reason: string };

export type AgentConfig = z.infer<typeof AgentConfig>;
export type AgentTemplate = z.infer<typeof AgentTemplate>;
export type NewsItem = z.infer<typeof NewsItem>;
export type Assistant = (typeof ASSISTANTS)[number];
export type Channel = (typeof CHANNELS)[number];
