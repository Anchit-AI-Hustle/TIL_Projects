import { ASSISTANT_INFO, TEMPLATES } from '@til/agent-engine';
import { MyAgents } from '../components/MyAgents.tsx';
import { deskTab, Shell } from '../components/Shell.tsx';

export default function MyAgentsPage() {
  return (
    <Shell>
      <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">My Agents</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">Ask when you have a question. Let an agent watch the rest, and stay quiet until something matters.</p>
      <div className="mt-8 mb-12 grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-rule bg-surface p-6">
          <h2 className="font-display text-2xl font-bold">Mode 01: Reactive In-App Discovery</h2>
          <p className="mt-2 text-muted">You ask, and the assistant answers in the app with charts, sources and follow-up questions.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.values(ASSISTANT_INFO).map(({ label, tab }) => (
              <a key={tab} href={deskTab(tab)} className="inline-flex min-h-11 items-center rounded-md border border-ink/25 px-4 font-semibold hover:border-ink">Open {label}</a>
            ))}
          </div>
        </section>
        <section className="rounded-lg bg-ink p-6 text-white">
          <h2 className="font-display text-2xl font-bold">Mode 02: Proactive Alerting Layer</h2>
          <p className="mt-2 text-white/75">Your agent watches the news against your rules and sends an alert only when a story passes all of them.</p>
          <p className="mt-4 text-sm text-white/65">Designed for</p>
          <ul className="mt-1 flex flex-wrap gap-2">
            {['2-3 line high-signal alerts', 'Deep-link back to app', 'Zero cannibalization'].map((b) => <li key={b} className="rounded-md border border-white/30 px-3 py-2">{b}</li>)}
          </ul>
        </section>
      </div>
      <MyAgents templates={TEMPLATES} />
    </Shell>
  );
}
