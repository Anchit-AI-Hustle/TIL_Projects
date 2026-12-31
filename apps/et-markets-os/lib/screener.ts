import { parseQuery } from './nlq.ts';
import type { Rule, ScreenerResult, Source, Stock, Tier } from './types.ts';

export interface Preset { id: string; name: string; blurb: string; query: string; tier: Tier }

export const PRESETS: Preset[] = [
  { id: 'safe-bluechips', tier: 'Beginner', name: 'Safe Bluechips', blurb: 'Large, steady companies with little debt.', query: 'large cap, debt/eq < 1, beta < 1.1' },
  { id: 'sip-wealth', tier: 'Beginner', name: 'Consistent SIP Wealth Creators', blurb: 'Grew wealth steadily over 5 years.', query: '5y return > 15, roce > 12' },
  { id: 'roce-low-debt', tier: 'Amateur', name: 'High ROCE + Low Debt', blurb: 'Efficient businesses that do not need borrowing.', query: 'roce > 20, debt/eq < 0.5' },
  { id: 'undervalued-growth', tier: 'Amateur', name: 'Undervalued Growth', blurb: 'Profit growing faster than the price tag.', query: 'pe < 25, profit growth > 15' },
  { id: 'breakout', tier: 'Pro', name: 'Breakout Watch', blurb: 'Within 8% of 52W high with volume building.', query: 'within 8% of 52 week high, volume shock > 0.8' },
  { id: 'oversold-quality', tier: 'Pro', name: 'Oversold Quality', blurb: 'Good ROCE, beaten-down RSI.', query: 'rsi < 45, roce > 15' },
  { id: 'momentum-factor', tier: 'Godmode', name: 'Momentum Factor Top Decile', blurb: 'Factor momentum above 65.', query: 'momentum score > 65' },
  { id: 'low-beta-carry', tier: 'Godmode', name: 'Low Beta Carry', blurb: 'Beta under 0.9 paying 2%+ yield.', query: 'beta < 0.9 and dividend yield > 2' },
  { id: 'iv-rich', tier: 'Godmode', name: 'IV Rich, OI Building', blurb: 'Option sellers: elevated IV with rising OI.', query: 'iv > 18 and oi change > 0' },
];

export const COLUMNS: Record<Tier, (keyof Stock)[]> = {
  Beginner: ['name', 'price', 'return5y', 'risk'],
  Amateur: ['name', 'price', 'changePct', 'pe', 'roce', 'debtEquity', 'promoter', 'return5y'],
  Pro: ['symbol', 'price', 'changePct', 'pe', 'roce', 'debtEquity', 'rsi', 'proximity52', 'volumeShock', 'aiScore'],
  Godmode: ['symbol', 'price', 'changePct', 'pe', 'roce', 'rsi', 'proximity52', 'volumeShock', 'beta', 'oiChangePct', 'iv', 'factorQuality', 'factorMomentum', 'factorValue', 'aiScore'],
};

export const presetsFor = (tier: Tier) => PRESETS.filter((p) => p.tier === tier);

export interface Backtest { basket5y: number; universe5y: number; basketToday: number; universeToday: number; hitRate: number; n: number }

export function backtest(rows: Stock[], universe: Stock[]): Backtest {
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const u5 = avg(universe.map((s) => s.return5y));
  return {
    basket5y: r2(avg(rows.map((s) => s.return5y))),
    universe5y: r2(u5),
    basketToday: r2(avg(rows.map((s) => s.changePct))),
    universeToday: r2(avg(universe.map((s) => s.changePct))),
    hitRate: rows.length ? Math.round((rows.filter((s) => s.return5y > u5).length / rows.length) * 100) : 0,
    n: rows.length,
  };
}

export function runScreener(stocks: Stock[], opts: { tier: Tier; query?: string; preset?: string; sort?: keyof Stock; dir?: 'asc' | 'desc' }, source: Source): ScreenerResult & { groups: Rule[][]; backtest: Backtest } {
  const preset = opts.preset ? PRESETS.find((p) => p.id === opts.preset) ?? null : null;
  const query = (opts.query ?? '').trim() || preset?.query || '';
  const parsed = parseQuery(query);
  const groups = parsed.groups;
  let rows = stocks.filter((s) => groups.length === 0 || groups.some((g) => g.every((r) => cmp(s, r))));
  if (opts.tier === 'Beginner') rows = rows.filter((s) => s.risk !== 'High');
  const sort = opts.sort ?? (opts.tier === 'Beginner' ? 'return5y' : 'aiScore');
  const dir = opts.dir ?? 'desc';
  rows = [...rows].sort((a, b) => {
    const x = a[sort], y = b[sort];
    const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
    return dir === 'asc' ? d : -d;
  });
  return {
    tier: opts.tier,
    query,
    preset: preset?.id ?? null,
    rules: parsed.rules,
    groups,
    unparsed: parsed.unparsed,
    columns: COLUMNS[opts.tier],
    rows,
    total: stocks.length,
    source,
    backtest: backtest(rows, stocks),
  };
}

function cmp(s: Stock, r: Rule) {
  const v = s[r.field];
  if (typeof r.value === 'string') return String(v).toLowerCase() === r.value.toLowerCase();
  const n = Number(v);
  return r.op === '<' ? n < r.value : r.op === '<=' ? n <= r.value : r.op === '>' ? n > r.value : r.op === '>=' ? n >= r.value : n === r.value;
}

const esc = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(rows: Stock[], columns: (keyof Stock)[]): string {
  const cols: (keyof Stock)[] = columns.includes('symbol') ? columns : ['symbol', ...columns];
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') + '\n';
}
