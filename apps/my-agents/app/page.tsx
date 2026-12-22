// Step 1 screen: proves the shared contract reaches the interface.
// Step 3 replaces it with the dual-mode header, builder, preview and agent list.
import { TEMPLATES } from '@til/agent-engine';

export default function MyAgentsPage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
      <h1 className="font-display text-4xl font-bold sm:text-5xl">My Agents</h1>
      <p className="mt-3 max-w-prose text-muted">
        News agents that watch the topics you choose and stay quiet until something matters. Start from one of these.
      </p>
      <ul className="mt-10 divide-y divide-rule border-y border-rule">
        {TEMPLATES.map(({ id, description, tags, defaultConfig }) => (
          <li key={id} className="grid gap-2 py-6 sm:grid-cols-[1fr_auto] sm:gap-8">
            <div>
              <h2 className="font-display text-xl font-bold">{defaultConfig.name}</h2>
              <p className="mt-1 max-w-prose text-muted">{description}</p>
            </div>
            <p className="text-sm text-crimson sm:max-w-56 sm:text-right">{tags.join(' · ')}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
