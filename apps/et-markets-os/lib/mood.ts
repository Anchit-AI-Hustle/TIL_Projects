import type { MarketMood, Source, Stock } from './types.ts';
import { MACRO_REF } from './universe.ts';
import { nowIso } from './upstream.ts';

const r2 = (n: number) => Math.round(n * 100) / 100;

export function istSession(now = new Date()) {
  const ist = new Date(now.getTime() + (330 + now.getTimezoneOffset()) * 60_000);
  const mins = ist.getHours() * 60 + ist.getMinutes();
  const day = ist.getDay();
  const weekday = day >= 1 && day <= 5;
  const open = weekday && mins >= 555 && mins <= 930;
  const hh = String(ist.getHours()).padStart(2, '0'), mm = String(ist.getMinutes()).padStart(2, '0');
  const label = !weekday ? 'Weekend: markets closed' : mins < 525 ? 'Pre-open: Pre-Market Brief live' : mins < 555 ? 'Pre-open session' : open ? 'Market open: 9:15 AM to 3:30 PM IST' : mins < 960 ? 'Closed: Post-Market Wrap at 4:00 PM' : 'Closed: Post-Market Wrap live';
  return { open, label, istTime: `${hh}:${mm} IST`, minutes: mins, weekday };
}

/** Market-cap weighted change of a set of live constituents. */
export function weightedChange(stocks: Stock[]) {
  const live = stocks.filter((s) => s.live);
  const w = live.reduce((a, s) => a + s.marketCapCr, 0);
  return w ? r2(live.reduce((a, s) => a + s.changePct * s.marketCapCr, 0) / w) : null;
}

const FLOWS = [
  { date: 'D-4', fii: -2140, dii: 3315 },
  { date: 'D-3', fii: 812, dii: 1204 },
  { date: 'D-2', fii: -3577, dii: 4410 },
  { date: 'D-1', fii: -1268, dii: 2096 },
  { date: 'Today (prov.)', fii: -945, dii: 1630 },
];

const CORR_LABELS = ['NIFTY', 'BANKNIFTY', 'NIFTY IT', 'VIX', 'Gold', 'Crude', 'USD/INR', 'US 10Y'];
const CORR = [
  [1, 0.91, 0.72, -0.68, -0.12, 0.08, -0.41, -0.33],
  [0.91, 1, 0.55, -0.61, -0.15, 0.05, -0.38, -0.29],
  [0.72, 0.55, 1, -0.49, -0.04, -0.02, 0.21, -0.37],
  [-0.68, -0.61, -0.49, 1, 0.22, 0.11, 0.35, 0.18],
  [-0.12, -0.15, -0.04, 0.22, 1, 0.19, 0.27, -0.52],
  [0.08, 0.05, -0.02, 0.11, 0.19, 1, 0.31, 0.24],
  [-0.41, -0.38, 0.21, 0.35, 0.27, 0.31, 1, 0.44],
  [-0.33, -0.29, -0.37, 0.18, -0.52, 0.24, 0.44, 1],
];

export function buildMood(stocks: Stock[], source: Source, now = new Date()): MarketMood {
  const n = stocks.length || 1;
  const advances = stocks.filter((s) => s.changePct > 0).length;
  const declines = stocks.filter((s) => s.changePct < 0).length;
  const near52High = stocks.filter((s) => s.proximity52 <= 5).length;
  const near52Low = stocks.filter((s) => s.price <= s.low52 * 1.05).length;
  const vix = MACRO_REF.find((m) => m.name === 'INDIA VIX')!.value;
  const score = Math.round(Math.max(0, Math.min(100, 50 + ((advances - declines) / n) * 30 + ((near52High - near52Low) / n) * 25 - (vix - 14) * 1.5)));
  const label: MarketMood['mood']['label'] = score < 20 ? 'Extreme Fear' : score < 42 ? 'Fear' : score < 58 ? 'Neutral' : score < 80 ? 'Greed' : 'Extreme Greed';

  const nifty = weightedChange(stocks);
  const bank = weightedChange(stocks.filter((s) => s.sector === 'Banks'));
  const it = weightedChange(stocks.filter((s) => s.sector === 'IT'));
  const computed: Record<string, number | null> = { 'NIFTY 50': nifty, SENSEX: nifty, 'BANK NIFTY': bank, 'NIFTY IT': it };
  const indices = MACRO_REF.filter((m) => m.kind === 'index').map((m) => {
    const c = computed[m.name];
    const live = c !== null && c !== undefined;
    return { name: m.name, value: live ? r2((m.value / (1 + m.changePct / 100)) * (1 + c / 100)) : m.value, changePct: live ? c : m.changePct, live };
  });
  const macro = MACRO_REF.filter((m) => m.kind === 'macro').map((m) => ({ name: m.name, value: m.value, changePct: m.changePct, unit: 'unit' in m ? m.unit : '', live: false }));

  const bySector = new Map<string, Stock[]>();
  for (const s of stocks) bySector.set(s.sector, [...(bySector.get(s.sector) ?? []), s]);
  const sectors = [...bySector].map(([sector, list]) => ({
    sector,
    changePct: r2(list.reduce((a, s) => a + s.changePct, 0) / list.length),
    count: list.length,
    leaders: [...list].sort((a, b) => b.changePct - a.changePct).slice(0, 3).map((s) => s.symbol),
  })).sort((a, b) => b.changePct - a.changePct);

  const by = (f: (a: Stock, b: Stock) => number, k = 5) => [...stocks].sort(f).slice(0, k);
  const session = istSession(now);
  return {
    breadth: { advances, declines, unchanged: n - advances - declines, ratio: r2(advances / Math.max(1, declines)), universe: n },
    periodic: { near52High, near52Low, ratio: r2(near52High / Math.max(1, near52Low)) },
    mood: { score, label },
    indices,
    macro,
    sectors,
    flows: FLOWS,
    correlations: { labels: CORR_LABELS, matrix: CORR },
    movers: {
      gainers: by((a, b) => b.changePct - a.changePct),
      losers: by((a, b) => a.changePct - b.changePct),
      volumeShockers: by((a, b) => b.volumeShock - a.volumeShock),
      near52High: by((a, b) => a.proximity52 - b.proximity52),
      near52Low: by((a, b) => a.price / a.low52 - b.price / b.low52),
    },
    quotes: Object.fromEntries(stocks.map((s) => [s.symbol, { price: s.price, changePct: s.changePct }])),
    session: { open: session.open, label: session.label, istTime: session.istTime },
    source: { ...source, fetchedAt: nowIso(), note: `${source.note ?? ''} Breadth, sector heatmap and Nifty/Bank/IT changes computed from live constituents. VIX, commodities, FX, US 10Y, FII/DII and correlations are a reference snapshot.`.trim() },
  };
}
