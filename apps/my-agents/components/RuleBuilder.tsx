import type { Group, GroupKind } from '../lib/rule-view.ts';
import { AddWord, Chip, field, quiet } from './ui.tsx';

const KINDS: [GroupKind, string][] = [
  ['all', 'ALL of these (AND)'], ['any', 'ANY of these (OR)'], ['none', 'NONE of these (NOT)'], ['notAll', 'NOT ALL of these together'],
];
const MAX_LEVEL = 3;

export function RuleBuilder({ group, onChange, onRemove, level = 1, position = '' }: {
  group: Group; onChange: (group: Group) => void; onRemove?: () => void; level?: number; position?: string;
}) {
  const setItems = (items: Group['items']) => onChange({ ...group, items });
  const replace = (index: number, item: Group['items'][number]) => setItems(group.items.map((old, i) => (i === index ? item : old)));
  const remove = (index: number) => setItems(group.items.filter((_, i) => i !== index));
  const name = position ? `Rule group ${position}` : 'Main rule';
  return (
    <div role="group" aria-label={name} className={`grid gap-3 ${level > 1 ? 'border-l-2 border-crimson/50 pl-3 sm:pl-4' : ''}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <select aria-label={`${name}: how to match`} value={group.kind} onChange={(e) => onChange({ ...group, kind: e.target.value as GroupKind })} className={`${field} w-auto! max-w-full font-semibold`}>
          {KINDS.map(([kind, text]) => <option key={kind} value={kind}>{text}</option>)}
        </select>
        {onRemove && <button type="button" className={quiet} onClick={onRemove} aria-label={`Remove ${name.toLowerCase()}`}>Remove group</button>}
      </div>
      <div className="flex flex-wrap gap-2">
        {group.items.map((item, i) => item.type === 'term' && (
          <Chip key={i} name={item.value} onRemove={() => remove(i)}>
            {item.value}
            <button type="button" onClick={() => replace(i, { ...item, field: item.field === 'any' ? 'headline' : 'any' })}
              aria-label={`${item.value}: look in ${item.field === 'any' ? 'the whole story' : 'the headline only'}. Change`}
              className="ml-2 min-h-11 text-sm text-muted underline decoration-dotted underline-offset-4 hover:text-ink">
              {item.field === 'any' ? 'whole story' : 'headline only'}
            </button>
          </Chip>
        ))}
        <AddWord label="Word or phrase" onAdd={(value) => setItems([...group.items, { type: 'term', value, field: 'any' }])} />
      </div>
      {group.items.map((item, i) => item.type === 'group' && (
        <RuleBuilder key={i} group={item} level={level + 1} position={`${position}${position && '.'}${group.items.slice(0, i + 1).filter((x) => x.type === 'group').length}`}
          onChange={(g) => replace(i, g)} onRemove={() => remove(i)} />
      ))}
      {level < MAX_LEVEL && (
        <button type="button" className={`${quiet} justify-self-start`} onClick={() => setItems([...group.items, { type: 'group', kind: 'any', items: [] }])}>
          Add a group inside{position ? ` group ${position}` : ''}
        </button>
      )}
    </div>
  );
}
