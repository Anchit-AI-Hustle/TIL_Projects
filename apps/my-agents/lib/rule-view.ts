// The rule tree as the builder shows it: groups of words, where NOT is a kind of group.
import type { RuleNode } from '@til/agent-engine';

export type GroupKind = 'all' | 'any' | 'none' | 'notAll';
export type Term = { type: 'term'; value: string; field: 'any' | 'headline' };
export type Group = { type: 'group'; kind: GroupKind; items: (Term | Group)[] };

const group = (kind: GroupKind, items: Group['items']): Group => ({ type: 'group', kind, items });
const OPPOSITE: Record<GroupKind, GroupKind> = { all: 'notAll', notAll: 'all', any: 'none', none: 'any' };

function toItem(node: RuleNode): Term | Group {
  return node.op === 'TERM' ? { type: 'term', value: node.value, field: node.field } : toGroup(node);
}

export function toGroup(node: RuleNode): Group {
  if (node.op === 'TERM') return group('any', [toItem(node)]);
  if (node.op === 'NOT') { const inner = toGroup(node.child); return group(OPPOSITE[inner.kind], inner.items); }
  return group(node.op === 'AND' ? 'all' : 'any', node.children.map(toItem));
}

export function toRule({ kind, items }: Group): RuleNode {
  const children = items.map((i): RuleNode => (i.type === 'term' ? { op: 'TERM', value: i.value, field: i.field } : toRule(i)));
  if (kind === 'all') return { op: 'AND', children };
  if (kind === 'any') return { op: 'OR', children };
  return { op: 'NOT', child: { op: kind === 'none' ? 'OR' : 'AND', children } };
}
