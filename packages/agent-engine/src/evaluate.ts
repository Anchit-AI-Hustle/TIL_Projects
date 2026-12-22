// Decides whether one story is worth sending for one agent. Pure: no clock, network or storage.
import { fullText, mentions, sameText } from './match.ts';
import type { AgentConfig, Channel, Decision, NewsItem, RuleNode, Stage } from './types.ts';

export function matchesRule(node: RuleNode, item: Pick<NewsItem, 'headline' | 'body'>): boolean {
  switch (node.op) {
    case 'AND': return node.children.every((child) => matchesRule(child, item));
    case 'OR': return node.children.some((child) => matchesRule(child, item));
    case 'NOT': return !matchesRule(node.child, item);
    case 'TERM': return mentions(node.field === 'headline' ? item.headline : fullText(item), node.value);
  }
}

type Entity = AgentConfig['entityFilters']['include'][number];
const hasEntity = (item: NewsItem, entity: Entity) =>
  [entity.name, ...entity.aliases].some((name) => item.entities.some((e) => sameText(e, name)) || mentions(fullText(item), name));

function scopeProblem({ scope, assistantTarget }: AgentConfig, item: NewsItem): string | null {
  if (item.source !== assistantTarget) return 'Published by a different brand';
  if (scope.type === 'domain') return null;
  const found = scope.topics.some((topic) => item.topics.some((t) => sameText(t, topic)) || mentions(fullText(item), topic));
  return found ? null : `Not about ${scope.topics.join(' or ')}`;
}

function entityProblem({ entityFilters: { match, include, exclude } }: AgentConfig, item: NewsItem): string | null {
  const blocked = exclude.find((e) => hasEntity(item, e));
  if (blocked) return `Mentions ${blocked.name}, which is excluded`;
  if (!include.length) return null;
  const missing = include.filter((e) => !hasEntity(item, e));
  if (match === 'all' ? missing.length === 0 : missing.length < include.length) return null;
  return match === 'all' ? `Does not mention ${missing.map((e) => e.name).join(', ')}` : 'Mentions none of the chosen names';
}

function materialityProblem({ materiality: m }: AgentConfig, item: NewsItem): string | null {
  if (m.breakingOnly && !item.isBreaking) return 'Not breaking news';
  if (item.materialityScore < m.minScore) return `Scored ${item.materialityScore}, needs ${m.minScore}`;
  if (item.sourceCount < m.minSources) return `Confirmed by ${item.sourceCount}, needs ${m.minSources} sources`;
  if (m.minMovePercent !== null && Math.abs(item.movePercent ?? 0) < m.minMovePercent) {
    return item.movePercent === null ? 'No price move reported' : `Moved ${Math.abs(item.movePercent)}%, needs ${m.minMovePercent}%`;
  }
  if (m.sentiment !== 'any' && item.sentiment !== m.sentiment) return `Tone is ${item.sentiment}, needs ${m.sentiment}`;
  return null;
}

/** `alreadySent` lists the channels that have carried this story for this agent. */
export function evaluate(config: AgentConfig, item: NewsItem, alreadySent: readonly Channel[] = []): Decision {
  const checks: [Stage, () => string | null][] = [
    ['scope', () => scopeProblem(config, item)],
    ['rules', () => (matchesRule(config.ruleTree, item) ? null : 'Does not meet the AND / OR / NOT rules')],
    ['entities', () => entityProblem(config, item)],
    ['materiality', () => materialityProblem(config, item)],
    ['duplicate', () => (config.channels.every((c) => alreadySent.includes(c)) ? 'Already sent' : null)],
  ];
  for (const [stage, problem] of checks) {
    const reason = problem();
    if (reason) return { outcome: 'suppress', stage, reason };
  }
  return { outcome: 'send' };
}
