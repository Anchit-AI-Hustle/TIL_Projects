/** Shared types for the ET Markets OS client and the /api/et backend. No server-only imports here. */

export const TIERS = ['Beginner', 'Amateur', 'Pro', 'Godmode'] as const;
export type Tier = (typeof TIERS)[number];
export const MODES = ['Investor', 'Trader', 'Both'] as const;
export type Mode = (typeof MODES)[number];
export const ASSETS = ['Equities', 'F&O', 'Mutual Funds', 'ETFs', 'IPOs', 'Bonds/NPS', 'Commodities', 'Forex', 'US Stocks', 'Crypto'] as const;
export type Asset = (typeof ASSETS)[number];
export type Plan = 'Free' | 'Pro';

export const tierIndex = (t: Tier) => TIERS.indexOf(t);
export const atLeast = (t: Tier, min: Tier) => tierIndex(t) >= tierIndex(min);

export interface NotificationPrefs {
  marketOpenClose: boolean;
  minorIndexMoves: boolean;
  fnoPromos: boolean;
  watchlistMoves: boolean;
  earningsAlerts: boolean;
  agentAlerts: boolean;
  dailyBriefs: boolean;
  quietHours: boolean;
}

export interface Profile {
  onboarded: boolean;
  name: string;
  tier: Tier;
  mode: Mode;
  assets: Asset[];
  plan: Plan;
  trialEndsAt: string | null;
  researchMode: boolean;
  notifications: NotificationPrefs;
  watchlist: string[];
  learning: { completed: string[]; streak: number; lastActive: string | null; history: string[] };
  stats: { alertsFired: number; redFlagsCaught: number; csvExports: number; conceptsLearned: number };
  createdAt: string;
}

export interface Stock {
  symbol: string;
  companyId: string;
  name: string;
  sector: string;
  price: number;
  change: number;
  changePct: number;
  open: number;
  high: number;
  low: number;
  prevClose: number;
  volume: number;
  avgVolume: number;
  volumeShock: number;
  high52: number;
  low52: number;
  proximity52: number;
  beta: number;
  pe: number;
  roce: number;
  debtEquity: number;
  promoter: number;
  return5y: number;
  rsi: number;
  marketCapCr: number;
  dividendYield: number;
  salesGrowth3y: number;
  profitGrowth3y: number;
  oiChangePct: number;
  iv: number;
  factorQuality: number;
  factorMomentum: number;
  factorValue: number;
  aiScore: number;
  risk: 'Low' | 'Medium' | 'High';
  fno: boolean;
  live: boolean;
  updatedAt: string;
}

export interface Rule { field: keyof Stock; op: '<' | '<=' | '>' | '>=' | '='; value: number | string; label: string }

export interface ScreenerResult {
  tier: Tier;
  query: string;
  preset: string | null;
  rules: Rule[];
  unparsed: string[];
  columns: (keyof Stock)[];
  rows: Stock[];
  total: number;
  source: Source;
}

export interface Source { live: boolean; upstream: string; cached: boolean; note?: string; fetchedAt: string }

export interface FeedItem {
  id: string;
  title: string;
  link: string;
  published: string;
  asset: Asset;
  section: string;
  original: string;
  impact: 'High' | 'Medium' | 'Low';
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  symbols: string[];
  framing: { heading: string; bullets: string[]; tag: string };
  proOnly: boolean;
}

export interface AlertRule {
  id: string;
  kind: 'price' | 'screener' | 'agent';
  name: string;
  symbol?: string;
  direction?: 'above' | 'below';
  price?: number;
  query?: string;
  expression?: string;
  channels: ('inapp' | 'push' | 'whatsapp')[];
  createdAt: string;
  lastFired: string | null;
  fireCount: number;
  known?: string[];
}

export interface AlertFire {
  alertId: string;
  name: string;
  kind: AlertRule['kind'];
  title: string;
  body: string;
  deepLink: string;
  symbol?: string;
  whatsapp: string;
  push: { title: string; body: string };
  simulated: boolean;
  at: string;
}

export interface Trade { id: string; symbol: string; side: 'BUY' | 'SELL'; qty: number; price: number; at: string; kind: 'trade' | 'sip' }
export interface Sip { id: string; symbol: string; amount: number; startedAt: string; months: number }

export interface Holding { symbol: string; name: string; sector: string; qty: number; avgPrice: number; invested: number; price: number; value: number; pnl: number; pnlPct: number }

export interface SandboxPortfolio {
  cash: number;
  startingCash: number;
  holdings: Holding[];
  trades: Trade[];
  sips: Sip[];
  invested: number;
  currentValue: number;
  pnl: number;
  pnlPct: number;
  xirr: number | null;
  source: Source;
}

export interface XrayHolding { symbol: string; qty: number; avgPrice: number }
export interface MfHolding { scheme: string; amount: number }

export interface XrayReport {
  broker: string;
  holdings: (Holding & { weight: number; pe: number; roce: number; flags: string[] })[];
  invested: number;
  value: number;
  pnl: number;
  xirr: number | null;
  weightedPe: number;
  weightedRoce: number;
  sectors: { sector: string; weight: number }[];
  concentration: { level: 'Healthy' | 'Watch' | 'Concentrated'; top: string; topWeight: number; hhi: number };
  redFlags: { symbol: string; severity: 'High' | 'Medium'; flag: string }[];
  overlap: { a: string; b: string; overlapPct: number; common: string[] }[];
  allocation: { bucket: string; weight: number; target: number }[];
  health: number;
  source: Source;
}

export interface MarketMood {
  breadth: { advances: number; declines: number; unchanged: number; ratio: number; universe: number };
  periodic: { near52High: number; near52Low: number; ratio: number };
  mood: { score: number; label: 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed' };
  indices: { name: string; value: number; changePct: number; live: boolean }[];
  macro: { name: string; value: number; changePct: number; unit: string; live: boolean }[];
  sectors: { sector: string; changePct: number; count: number; leaders: string[] }[];
  flows: { date: string; fii: number; dii: number }[];
  correlations: { labels: string[]; matrix: number[][] };
  movers: { gainers: Stock[]; losers: Stock[]; volumeShockers: Stock[]; near52High: Stock[]; near52Low: Stock[] };
  quotes?: Record<string, { price: number; changePct: number }>;
  session: { open: boolean; label: string; istTime: string };
  source: Source;
}

export interface StockIQ {
  symbol: string;
  story: string;
  management: { promise: string; delivery: string; verdict: 'Delivered' | 'Partly' | 'Missed' }[];
  bull: string[];
  bear: string[];
  levels: { pivot: number; r1: number; r2: number; s1: number; s2: number; stop: number; trend: 'Up' | 'Down' | 'Sideways' };
  legends: { name: string; style: string; score: number }[];
  scores: { quality: number; valuation: number; momentum: number; overall: number };
  explain: Record<Tier, string>;
}
