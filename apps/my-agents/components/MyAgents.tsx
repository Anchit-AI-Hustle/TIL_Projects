'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AgentConfig, AgentTemplate, Channel } from '@til/agent-engine';
import { explain } from '../lib/explain.ts';
import type { RunReport } from '../lib/run.ts';
import type { SentMessage, StoredAgent } from '../lib/store.ts';
import { Builder } from './Builder.tsx';
import { CHANNEL_NAMES, Preview } from './Preview.tsx';
import { button, primary, quiet } from './ui.tsx';

type Agent = Omit<StoredAgent, 'userId'>;
type Alert = Omit<SentMessage, 'agentId'>;
const STATUS = { simulated: 'Simulated', queued: 'Sending', sent: 'Sent', failed: 'Failed' };
const BLANK: AgentConfig = {
  name: '', assistantTarget: 'et', scope: { type: 'domain', topics: [] }, ruleTree: { op: 'OR', children: [] },
  entityFilters: { match: 'any', include: [], exclude: [] },
  materiality: { minScore: 70, minSources: 2, minMovePercent: null, breakingOnly: false, sentiment: 'any' },
  cadence: { type: 'threshold' }, channels: ['imessage_rcs', 'in_app'],
};

const describe = ({ cadence, channels }: AgentConfig) => {
  const when = cadence.type === 'breaking' ? 'As it breaks' : cadence.type === 'threshold' ? 'When limits are met' : `Daily at ${cadence.at}${cadence.timezone === 'Asia/Kolkata' ? ' IST' : ` (${cadence.timezone})`}`;
  return `${when} · ${channels.map((c: Channel) => CHANNEL_NAMES[c]).join(' and ')}`;
};

async function api(path: string, method = 'GET', body?: unknown) {
  let res: Response;
  try { res = await fetch(path, { method, body: body === undefined ? undefined : JSON.stringify(body) }); } catch { throw new Error('No connection. Nothing was changed.'); }
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.issues ? explain(json.issues) : json?.error ?? 'Something went wrong. Try again in a minute.');
  return json;
}

export function MyAgents({ templates }: { templates: AgentTemplate[] }) {
  const [draft, setDraft] = useState(templates[0]!.defaultConfig);
  const [editing, setEditing] = useState<string | null>(null);
  const [agents, setAgents] = useState<Agent[] | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; bad?: boolean; at: 'builder' | 'list' } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const builder = useRef<HTMLHeadingElement>(null);
  const saved = useRef<HTMLHeadingElement>(null);
  const workspace = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const [a, b] = await Promise.all([api('/api/agents'), api('/api/alerts')]);
    setAgents(a.agents);
    setAlerts(b.alerts);
  }, []);
  useEffect(() => { refresh().catch((e: Error) => { setAgents([]); setNotice({ text: e.message, bad: true, at: 'list' }); }); }, [refresh]);

  const act = async (at: 'builder' | 'list', work: () => Promise<string>) => {
    setBusy(true);
    setNotice(null);
    try {
      const text = await work();
      await refresh();
      setNotice({ text, at });
      return true;
    } catch (e) {
      setNotice({ text: (e as Error).message, bad: true, at });
      return false;
    } finally {
      setBusy(false);
    }
  };
  // Below xl the preview sits above the builder, so a loaded template shows its alert at once.
  const go = (ref: typeof builder) => { (ref === builder ? workspace : ref).current?.scrollIntoView({ block: 'start' }); ref.current?.focus({ preventScroll: true }); };
  const load = (config: AgentConfig, id: string | null = null) => { setDraft(config); setEditing(id); setNotice(null); go(builder); };

  const save = async () => {
    const ok = await act('list', async () => {
      if (editing) await api(`/api/agents/${editing}`, 'PUT', { config: draft }); else await api('/api/agents', 'POST', draft);
      return editing ? 'Changes saved.' : `${draft.name.trim()} is saved and active. Run it on the sample stories to see what it sends.`;
    });
    if (ok) { setEditing(null); go(saved); } else setNotice((n) => n && { ...n, at: 'builder' });
  };
  const run = (agent: Agent) => act('list', async () => {
    const { checked, runs } = await api('/api/agents/run', 'POST', { agentId: agent.id }) as { checked: number; runs: RunReport[] };
    const { messages, held } = runs[0]!;
    const before = held.filter((h) => h.stage === 'duplicate').length;
    if (messages.length) return `Checked ${checked} sample stories: ${new Set(messages.flatMap((m) => m.storyIds)).size} sent, ${held.length} held back. The alert is in the delivery log.`;
    return before ? 'Nothing new. This agent already sent its matching stories, and it never repeats one.' : `Checked ${checked} sample stories and none got through.`;
  });
  const message = (at: 'builder' | 'list') => (
    <p role="status" className={`min-h-6 ${notice?.bad ? 'text-crimson' : ''}`}>{notice?.at === at ? notice.text : ''}</p>
  );

  return (
    <>
      <section aria-labelledby="templates-title">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 id="templates-title" className="font-display text-2xl font-bold">Start from a template</h2>
          <button type="button" className={quiet} onClick={() => load(BLANK)}>Start from scratch</button>
        </div>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {templates.map(({ id, description, tags, defaultConfig }) => (
            <li key={id}>
              <button type="button" onClick={() => load(defaultConfig)} className="flex h-full w-full flex-col items-start rounded-lg border border-rule bg-surface p-5 text-left hover:border-crimson">
                <span className="font-display text-lg font-bold">{defaultConfig.name}</span>
                <span className="mt-1 text-muted">{description}</span>
                <span className="mt-auto pt-3 text-sm text-crimson">{tags.join(' · ')}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div ref={workspace} className="mt-12 grid scroll-mt-6 gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="builder-title" className="min-w-0">
          <h2 id="builder-title" ref={builder} tabIndex={-1} className="mb-5 scroll-mt-20 font-display text-2xl font-bold outline-none">{editing ? 'Edit agent' : 'Build an agent'}</h2>
          <Builder draft={draft} onChange={setDraft} />
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-rule pt-5">
            <button type="button" className={primary} disabled={busy} onClick={save}>{editing ? 'Save changes' : 'Save agent'}</button>
            {editing && <button type="button" className={button} onClick={() => { setEditing(null); setNotice(null); go(saved); }}>Cancel</button>}
            {message('builder')}
          </div>
        </section>
        <div className="order-first xl:sticky xl:order-none xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:self-start xl:overflow-y-auto"><Preview draft={draft} /></div>
      </div>

      <section aria-labelledby="agents-title" className="mt-14">
        <h2 id="agents-title" ref={saved} tabIndex={-1} className="scroll-mt-20 font-display text-2xl font-bold outline-none">Your agents</h2>
        {message('list')}
        {agents === null && <p className="text-muted">Loading…</p>}
        {agents?.length === 0 && <p className="text-muted">None yet. Save one above and it appears here.</p>}
        <ul className="divide-y divide-rule">
          {agents?.map((agent) => (
            <li key={agent.id} className="grid gap-x-6 py-4 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold break-words">{agent.config.name}</h3>
                <p className="text-muted">{agent.isActive ? 'Active' : 'Paused'} · {describe(agent.config)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5">
                {deleting === agent.id ? (
                  <>
                    <span>Delete it and its alerts?</span>
                    <button type="button" className={`${quiet} text-crimson`} disabled={busy} onClick={() => { setDeleting(null); if (editing === agent.id) setEditing(null); void act('list', async () => { await api(`/api/agents/${agent.id}`, 'DELETE'); return `${agent.config.name} was deleted.`; }); }}>Delete</button>
                    <button type="button" className={quiet} onClick={() => setDeleting(null)}>Keep</button>
                  </>
                ) : (
                  <>
                    <button type="button" className={quiet} disabled={busy} onClick={() => run(agent)} aria-label={`Run ${agent.config.name} on sample stories`}>Run on samples</button>
                    <button type="button" className={quiet} onClick={() => load(agent.config, agent.id)} aria-label={`Edit ${agent.config.name}`}>Edit</button>
                    <button type="button" className={quiet} disabled={busy} aria-label={`${agent.isActive ? 'Pause' : 'Resume'} ${agent.config.name}`}
                      onClick={() => act('list', async () => { await api(`/api/agents/${agent.id}`, 'PUT', { isActive: !agent.isActive }); return `${agent.config.name} is ${agent.isActive ? 'paused' : 'active again'}.`; })}>{agent.isActive ? 'Pause' : 'Resume'}</button>
                    <button type="button" className={quiet} onClick={() => setDeleting(agent.id)} aria-label={`Delete ${agent.config.name}`}>Delete</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="log-title" className="mt-12">
        <h2 id="log-title" className="font-display text-2xl font-bold">Delivery log</h2>
        {alerts.length === 0 && <p className="mt-1 text-muted">No alerts yet. Sample runs are simulated, so nothing is sent to a phone.</p>}
        <ul className="divide-y divide-rule">
          {alerts.map((a) => (
            <li key={a.messageId} className="grid gap-x-6 gap-y-1 py-4 md:grid-cols-[13rem_1fr]">
              <p className="text-muted"><span className="font-semibold text-ink">{STATUS[a.status]}</span> · {CHANNEL_NAMES[a.channel]}<br />
                <time dateTime={a.sentAt}>{new Date(a.sentAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</time>
              </p>
              <div className="min-w-0">
                <p className="text-sm text-muted">{a.agentName}</p>
                <p className="break-words whitespace-pre-line">{a.text}</p>
                <a href={a.deepLink} target="_blank" rel="noopener" className={`${quiet} text-crimson`}>Open the full story thread</a>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
