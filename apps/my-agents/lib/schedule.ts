import type { StoredAgent } from './store.ts';

const local = (at: Date, timeZone: string) => new Intl.DateTimeFormat('sv-SE', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).format(at);

/**
 * Breaking and threshold agents are due on every run. A brief is due once its
 * time has passed since it was last prepared, so a late scheduler still sends
 * it once, and a new agent waits for its first scheduled time.
 */
export function isDue({ config: { cadence }, createdAt, lastRunAt }: StoredAgent, now: Date): boolean {
  if (cadence.type !== 'digest') return true;
  const day = 86_400_000;
  const today = `${local(now, cadence.timezone).slice(0, 10)} ${cadence.at}`;
  const slot = today <= local(now, cadence.timezone) ? today : `${local(new Date(now.getTime() - day), cadence.timezone).slice(0, 10)} ${cadence.at}`;
  return local(new Date(lastRunAt ?? createdAt), cadence.timezone) < slot;
}
