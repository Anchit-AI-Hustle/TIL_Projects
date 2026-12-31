import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AlertFire, AlertRule, Profile, Sip, Trade } from './types.ts';

/** One JSON file holds every visitor. Writes are serialised and atomic (temp file then rename). */

export interface UserState {
  profile: Profile;
  alerts: AlertRule[];
  fires: AlertFire[];
  sandbox: { cash: number; startingCash: number; trades: Trade[]; sips: Sip[] };
  xray: { broker: string; syncedAt: string } | null;
}
interface Db { version: 1; users: Record<string, UserState> }

export const STARTING_CASH = 1_000_000;

export function defaultProfile(): Profile {
  return {
    onboarded: false,
    name: '',
    tier: 'Amateur',
    mode: 'Investor',
    assets: ['Equities', 'Mutual Funds', 'IPOs', 'Commodities'],
    plan: 'Free',
    trialEndsAt: null,
    researchMode: true,
    notifications: { marketOpenClose: false, minorIndexMoves: false, fnoPromos: false, watchlistMoves: true, earningsAlerts: true, agentAlerts: true, dailyBriefs: true, quietHours: true },
    watchlist: ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY'],
    learning: { completed: [], streak: 0, lastActive: null, history: [] },
    stats: { alertsFired: 0, redFlagsCaught: 0, csvExports: 0, conceptsLearned: 0 },
    createdAt: new Date().toISOString(),
  };
}

export function defaultUser(): UserState {
  return {
    profile: defaultProfile(),
    alerts: [
      { id: 'seed-price', kind: 'price', name: 'RELIANCE below 1,180', symbol: 'RELIANCE', direction: 'below', price: 1180, channels: ['inapp', 'whatsapp'], createdAt: new Date().toISOString(), lastFired: null, fireCount: 0 },
      { id: 'seed-agent', kind: 'agent', name: 'Nifty IT guidance watch', expression: 'Alert me if any Nifty IT stock drops 3% on high volume or cuts FY27 guidance', channels: ['inapp', 'push', 'whatsapp'], createdAt: new Date().toISOString(), lastFired: null, fireCount: 0 },
    ],
    fires: [],
    sandbox: { cash: STARTING_CASH, startingCash: STARTING_CASH, trades: [], sips: [] },
    xray: null,
  };
}

const dir = () => process.env.ET_OS_DATA_DIR || path.join(process.cwd(), '.data');
const file = () => path.join(dir(), 'et-markets-os.json');

let db: Db | null = null;
let chain: Promise<void> = Promise.resolve();

async function load(): Promise<Db> {
  if (db) return db;
  try {
    const parsed = JSON.parse(await readFile(file(), 'utf8')) as Db;
    db = parsed && parsed.users ? parsed : { version: 1, users: {} };
  } catch {
    db = { version: 1, users: {} };
  }
  return db;
}

async function persist() {
  const d = await load();
  try {
    await mkdir(dir(), { recursive: true });
    const tmp = `${file()}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(d));
    await rename(tmp, file());
  } catch {
    // Read-only runtime (e.g. Cloudflare Workers): keep state in memory for the isolate lifetime.
  }
}

/** Fills keys added after a visitor was first saved, so old records keep working. */
function migrate(u: UserState): UserState {
  const base = defaultUser();
  return {
    ...base,
    ...u,
    profile: { ...base.profile, ...u.profile, notifications: { ...base.profile.notifications, ...u.profile?.notifications }, learning: { ...base.profile.learning, ...u.profile?.learning }, stats: { ...base.profile.stats, ...u.profile?.stats } },
    sandbox: { ...base.sandbox, ...u.sandbox },
  };
}

export async function getUser(id: string): Promise<UserState> {
  const d = await load();
  const u = d.users[id];
  return u ? migrate(u) : defaultUser();
}

/** Read, change and save one visitor in a single serialised step. */
export function updateUser<T>(id: string, fn: (u: UserState) => T | Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const d = await load();
    const u = d.users[id] ? migrate(d.users[id]!) : defaultUser();
    const result = await fn(u);
    d.users[id] = u;
    await persist();
    return result;
  });
  chain = run.then(() => undefined, () => undefined);
  return run;
}

export async function userCount() { return Object.keys((await load()).users).length; }
