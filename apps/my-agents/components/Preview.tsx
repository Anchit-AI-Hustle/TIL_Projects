import { useEffect, useState } from 'react';
import type { AgentConfig, Channel, Outgoing } from '@til/agent-engine';
import { explain } from '../lib/explain.ts';
import { Choices } from './ui.tsx';

type Data = { sent: number; outgoing: Outgoing[]; results: { storyId: string; headline: string; outcome: string; reason?: string }[] };
type State = { data?: Data; problem?: string };
export const CHANNEL_NAMES: Record<Channel, string> = { imessage_rcs: 'iMessage / RCS', in_app: 'In-app' };

export function Preview({ draft }: { draft: AgentConfig }) {
  const [{ data, problem }, setState] = useState<State>({});
  const [wanted, setChannel] = useState<Channel>('imessage_rcs');

  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/agents/preview', { method: 'POST', body: JSON.stringify({ agent: draft }), signal: abort.signal });
        const body = await res.json();
        setState(res.ok ? { data: body } : { problem: explain(body.issues) });
      } catch {
        if (!abort.signal.aborted) setState({ problem: 'The preview could not load. Check your connection.' });
      }
    }, 250);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [draft]);

  const channel = draft.channels.includes(wanted) ? wanted : draft.channels[0];
  const messages = data?.outgoing.filter((o) => o.channel === channel) ?? [];
  const held = data?.results.filter((r) => r.outcome !== 'send') ?? [];
  return (
    <section aria-labelledby="preview-title" className="grid content-start gap-4">
      <h2 id="preview-title" className="font-display text-2xl font-bold">Live preview</h2>
      {draft.channels.length > 1 && channel && (
        <Choices label="Preview channel" value={channel} onChange={setChannel} options={draft.channels.map((c) => [c, CHANNEL_NAMES[c]] as const)} />
      )}
      <div className="mx-auto w-full max-w-88 rounded-[2.25rem] border-8 border-ink bg-white p-4 pb-8" data-testid="phone">
        <p className="border-b border-rule pb-3 text-center text-sm text-muted">{channel === 'in_app' ? 'Times app' : 'Times alerts'}</p>
        <div className="grid min-h-64 content-start gap-4 pt-4" aria-live="polite">
          {problem && <p className="text-crimson">{problem}</p>}
          {!problem && !data && <p className="text-muted">Checking sample stories…</p>}
          {!problem && data && !messages.length && <p className="text-muted">No sample story gets through, so this agent would stay quiet.</p>}
          {!problem && messages.map((m) => (
            <article key={m.storyIds.join()} className={channel === 'in_app' ? 'rounded-xl border border-rule bg-canvas p-4' : 'mr-4 rounded-2xl rounded-bl-md bg-bubble p-4'}>
              {m.lines.map((line, i) => <p key={i} data-line className={i === 0 ? 'font-semibold' : 'mt-1'}>{line}</p>)}
              <a href={m.deepLink} target="_blank" rel="noopener" className="mt-3 flex min-h-11 items-center border-t border-ink/15 pt-2 font-semibold text-crimson">{m.message.button.label}</a>
            </article>
          ))}
        </div>
      </div>
      {!problem && data && (
        <details className="border-y border-rule">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{data.sent} of {data.results.length} sample stories get through. Why not the rest?</summary>
          <ul className="grid gap-3 pb-4">
            {held.map((r) => <li key={r.storyId}><span className="block">{r.headline.replace('[Sample] ', '')}</span><span className="text-muted">{r.reason}</span></li>)}
          </ul>
        </details>
      )}
    </section>
  );
}
