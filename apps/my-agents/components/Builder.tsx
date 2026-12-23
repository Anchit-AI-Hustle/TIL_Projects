import { useState } from 'react';
import type { AgentConfig, Assistant, Channel } from '@til/agent-engine';
import { toGroup, toRule } from '../lib/rule-view.ts';
import { RuleBuilder } from './RuleBuilder.tsx';
import { AddWord, Chip, Choices, field, Fieldset } from './ui.tsx';

type Entities = AgentConfig['entityFilters'];
type EntityType = Entities['include'][number]['type'];
type Materiality = AgentConfig['materiality'];

const BRANDS: [Assistant, string][] = [['et', 'The Economic Times'], ['toi', 'The Times of India'], ['health', 'Times Health+'], ['marathon', 'Times Marathon']];
const TYPES: [EntityType, string][] = [['company', 'Company'], ['regulator', 'Regulator'], ['ticker', 'Ticker'], ['person', 'Person'], ['sector', 'Sector']];
const TONES: [Materiality['sentiment'], string][] = [['any', 'Any tone'], ['positive', 'Positive only'], ['negative', 'Negative only'], ['neutral', 'Neutral only']];

export function Builder({ draft, onChange }: { draft: AgentConfig; onChange: (draft: AgentConfig) => void }) {
  const [entityType, setEntityType] = useState<EntityType>('company');
  const [list, setList] = useState<'include' | 'exclude'>('include');
  const set = (patch: Partial<AgentConfig>) => onChange({ ...draft, ...patch });
  const setGate = (patch: Partial<Materiality>) => set({ materiality: { ...draft.materiality, ...patch } });
  const setEntities = (patch: Partial<Entities>) => set({ entityFilters: { ...draft.entityFilters, ...patch } });
  const { scope, materiality: gate, entityFilters: entities, cadence } = draft;
  const setTopics = (topics: string[]) => set({ scope: { ...scope, topics } as AgentConfig['scope'] });
  const setScope = (type: AgentConfig['scope']['type']) =>
    set({ scope: { type, topics: type === 'domain' ? [] : type === 'single' ? scope.topics.slice(0, 1) : scope.topics } as AgentConfig['scope'] });
  const setCadence = (type: 'breaking' | 'threshold' | 'digest') =>
    set({ cadence: type === 'digest' ? { type, at: '08:00', timezone: 'Asia/Kolkata' } : { type } });

  return (
    <div className="grid gap-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 font-semibold">Name
          <input className={`${field} font-normal`} maxLength={90} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="grid gap-1 font-semibold">Watch stories from
          <select className={`${field} font-normal`} value={draft.assistantTarget} onChange={(e) => set({ assistantTarget: e.target.value as Assistant })}>
            {BRANDS.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
          </select>
        </label>
      </div>

      <Fieldset title="What to watch">
        <Choices label="Scope" value={scope.type} onChange={setScope} options={[['single', 'Single topic'], ['combined', 'Combined topics'], ['domain', 'Everything']]} />
        {scope.type !== 'domain' && (
          <div className="flex flex-wrap gap-2">
            {scope.topics.map((topic, i) => <Chip key={topic} name={topic} onRemove={() => setTopics(scope.topics.filter((_, j) => j !== i))}>{topic}</Chip>)}
            {scope.topics.length < (scope.type === 'single' ? 1 : 8) && <AddWord label="Add a topic" onAdd={(t) => { if (!scope.topics.includes(t)) setTopics([...scope.topics, t]); }} />}
          </div>
        )}
      </Fieldset>

      <Fieldset title="Rules" hint="Words the story must or must not contain. Groups can sit inside groups.">
        <RuleBuilder group={toGroup(draft.ruleTree)} onChange={(group) => set({ ruleTree: toRule(group) })} />
      </Fieldset>

      <Fieldset title="Names" hint="Companies, regulators, tickers, people or sectors. Leave empty for any.">
        {entities.include.length > 1 && (
          <Choices label="Names to match" value={entities.match} onChange={(match) => setEntities({ match })} options={[['any', 'Mentions any of them'], ['all', 'Mentions all of them']]} />
        )}
        {(['include', 'exclude'] as const).map((key) => entities[key].length > 0 && (
          <div key={key} className="flex flex-wrap items-center gap-2">
            <span className="text-muted">{key === 'include' ? 'Must mention' : 'Never mention'}</span>
            {entities[key].map((e, i) => (
              <Chip key={e.name} name={e.name} onRemove={() => setEntities({ [key]: entities[key].filter((_, j) => j !== i) })}>
                {e.name} <span className="text-sm text-muted">{e.type}</span>
              </Chip>
            ))}
          </div>
        ))}
        <AddWord label="Add a name" onAdd={(name) => { if (!entities[list].some((e) => e.name === name)) setEntities({ [list]: [...entities[list], { type: entityType, name, aliases: [] }] }); }}>
          <select aria-label="Kind of name" className={`${field} w-auto!`} value={entityType} onChange={(e) => setEntityType(e.target.value as EntityType)}>
            {TYPES.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
          </select>
          <select aria-label="Must or never mention" className={`${field} w-auto!`} value={list} onChange={(e) => setList(e.target.value as 'include' | 'exclude')}>
            <option value="include">Must mention</option><option value="exclude">Never mention</option>
          </select>
        </AddWord>
      </Fieldset>

      <Fieldset title="How big it must be" hint="A story has to pass every limit here. Smaller news stays quiet.">
        <label className="grid gap-1">
          <span>Importance score of at least <strong>{gate.minScore}</strong> out of 100</span>
          <input type="range" min={0} max={100} step={1} value={gate.minScore} onChange={(e) => setGate({ minScore: Number(e.target.value) })} className="h-11 w-full accent-crimson" />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid content-start gap-1">Sources confirming it
            <select className={field} value={gate.minSources} onChange={(e) => setGate({ minSources: Number(e.target.value) })}>
              {[...new Set([1, 2, 3, 4, 5, gate.minSources])].map((n) => <option key={n} value={n}>{n === 1 ? '1 or more' : `At least ${n}`}</option>)}
            </select>
          </label>
          <label className="grid content-start gap-1">Price move, in %
            <input type="number" inputMode="decimal" min={0.1} max={100} step={0.1} placeholder="Any" className={field} value={gate.minMovePercent ?? ''}
              onChange={(e) => setGate({ minMovePercent: e.target.value === '' ? null : Number(e.target.value) })} />
          </label>
          <label className="grid content-start gap-1">Tone
            <select className={field} value={gate.sentiment} onChange={(e) => setGate({ sentiment: e.target.value as Materiality['sentiment'] })}>
              {TONES.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
          </label>
        </div>
        <Check checked={gate.breakingOnly} onChange={(breakingOnly) => setGate({ breakingOnly })}>Breaking news only</Check>
      </Fieldset>

      <Fieldset title="When and where">
        <Choices label="When to send" value={cadence.type} onChange={setCadence} options={[['breaking', 'As it breaks'], ['threshold', 'When limits are met'], ['digest', 'Daily brief']]} />
        {cadence.type === 'digest' && (
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1">Time ({cadence.timezone === 'Asia/Kolkata' ? 'IST' : cadence.timezone})
              <input type="time" required className={`${field} w-36!`} value={cadence.at} onChange={(e) => set({ cadence: { ...cadence, at: e.target.value } })} />
            </label>
            <Choices label="Brief" value={cadence.at === '08:00' ? 'morning' : cadence.at === '18:00' ? 'evening' : 'other'} options={[['morning', 'Morning, 8 AM'], ['evening', 'Evening, 6 PM']]}
              onChange={(v: 'morning' | 'evening' | 'other') => set({ cadence: { ...cadence, at: v === 'evening' ? '18:00' : '08:00' } })} />
          </div>
        )}
        <div className="flex flex-wrap gap-x-6">
          {([['imessage_rcs', 'iMessage / RCS'], ['in_app', 'In-app']] as [Channel, string][]).map(([id, text]) => (
            <Check key={id} checked={draft.channels.includes(id)}
              onChange={(on) => set({ channels: (['imessage_rcs', 'in_app'] as const).filter((c) => (c === id ? on : draft.channels.includes(c))) })}>{text}</Check>
          ))}
        </div>
      </Fieldset>
    </div>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 justify-self-start">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 accent-crimson" />{children}
    </label>
  );
}
