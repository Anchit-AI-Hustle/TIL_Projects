import type { ReactNode } from 'react';

const DESK = 'https://anchit-tandon.com/et-telecalling';
const NAV: [string, [string, string][]][] = [
  ['Conversion & Growth', [['Customer journeys', 'growth-lab'], ['Plan page', 'membership'], ['Membership Assistant', 'memberconcierge']]],
  ['Intelligence Assistants', [['Ask ET', 'et-assistant'], ['Ask TOI', 'toi-assistant'], ['Ask Health+', 'health-assistant'], ['Ask Marathon', 'marathon-assistant'], ['My Agents', 'my-agents']]],
  ['Sales Operations', [['Telecaller workspace', 'salesdesk'], ['AI TeleSuite', 'telesuite']]],
];
export const deskTab = (tab: string) => `${DESK}?tab=${tab}`;

function Nav() {
  return (
    <nav aria-label="One plan desk" className="grid gap-6">
      {NAV.map(([title, links]) => (
        <div key={title}>
          <p className="px-3 text-sm text-white/65">{title}</p>
          <ul className="mt-1">
            {links.map(([text, tab]) => {
              const here = tab === 'my-agents';
              return <li key={tab}><a href={here ? '/' : deskTab(tab)} aria-current={here ? 'page' : undefined} className={`flex min-h-11 items-center rounded-md px-3 ${here ? 'bg-white font-semibold text-ink' : 'hover:bg-white/10'}`}>{text}</a></li>;
            })}
          </ul>
        </div>
      ))}
      <a href={deskTab('overview')} className="flex min-h-11 items-center justify-center rounded-md bg-crimson font-semibold hover:bg-crimson-dark">Present overview</a>
    </nav>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:bg-surface focus:p-3">Skip to My Agents</a>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-rule bg-surface px-5 py-3 text-sm">
        <strong>TIMES | One plan desk</strong>
        <span className="text-muted">Independent product concept · No payments collected</span>
      </header>
      <div className="lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <details className="bg-ink px-5 text-white lg:hidden">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold">Menu</summary>
          <div className="py-4"><Nav /></div>
        </details>
        <aside className="hidden bg-ink px-3 py-6 text-white lg:block"><div className="sticky top-6"><Nav /></div></aside>
        <main id="main" className="mx-auto w-full max-w-6xl min-w-0 px-5 pt-8 pb-28 sm:px-8 sm:pt-12">{children}</main>
      </div>
      <a href={deskTab('telesuite')} className="fixed right-4 bottom-4 z-10 rounded-full bg-ink px-5 py-2 text-white shadow-lg hover:bg-black">
        <span className="block leading-tight font-semibold">AI TeleSuite Copilot</span>
        <span className="block text-sm text-white/75">Chat · Voice · Call Copilot</span>
      </a>
    </>
  );
}
