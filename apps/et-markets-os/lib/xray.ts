import { round, xirr } from './finance.ts';
import type { MfHolding, Source, Stock, XrayHolding, XrayReport } from './types.ts';
import { MF_HOLDINGS } from './universe.ts';

export interface BrokerPreset {
  id: 'zerodha' | 'groww' | 'cdsl';
  label: string;
  tagline: string;
  holdings: XrayHolding[];
  mfs: MfHolding[];
}

export const BROKER_PRESETS: Record<BrokerPreset['id'], BrokerPreset> = {
  zerodha: {
    id: 'zerodha',
    label: 'Zerodha Kite',
    tagline: 'Simulated equity + direct MF sync (8 stocks, 3 funds)',
    holdings: [
      { symbol: 'RELIANCE', qty: 45, avgPrice: 1120 },
      { symbol: 'HDFCBANK', qty: 80, avgPrice: 775 },
      { symbol: 'TCS', qty: 24, avgPrice: 2680 },
      { symbol: 'INFY', qty: 55, avgPrice: 1190 },
      { symbol: 'ICICIBANK', qty: 40, avgPrice: 1310 },
      { symbol: 'ASIANPAINT', qty: 18, avgPrice: 2890 },
      { symbol: 'TATASTEEL', qty: 260, avgPrice: 162 },
      { symbol: 'ADANIENT', qty: 14, avgPrice: 2420 },
    ],
    mfs: [
      { scheme: 'Parag Parikh Flexi Cap', amount: 180000 },
      { scheme: 'UTI Nifty 50 Index', amount: 140000 },
      { scheme: 'Mirae Asset Large Cap', amount: 110000 },
    ],
  },
  groww: {
    id: 'groww',
    label: 'Groww',
    tagline: 'Simulated retail SIP + bluechip sync (6 stocks, 3 funds)',
    holdings: [
      { symbol: 'ITC', qty: 180, avgPrice: 255 },
      { symbol: 'BHARTIARTL', qty: 35, avgPrice: 1490 },
      { symbol: 'TITAN', qty: 12, avgPrice: 3820 },
      { symbol: 'SUNPHARMA', qty: 25, avgPrice: 1710 },
      { symbol: 'TECHM', qty: 45, avgPrice: 1095 },
      { symbol: 'BAJFINANCE', qty: 42, avgPrice: 910 },
    ],
    mfs: [
      { scheme: 'Axis Bluechip', amount: 120000 },
      { scheme: 'UTI Nifty 50 Index', amount: 150000 },
      { scheme: 'SBI Small Cap', amount: 90000 },
    ],
  },
  cdsl: {
    id: 'cdsl',
    label: 'CDSL e-CAS',
    tagline: 'Consolidated demat + MF statement (7 stocks, 2 funds)',
    holdings: [
      { symbol: 'SBIN', qty: 95, avgPrice: 820 },
      { symbol: 'LT', qty: 20, avgPrice: 3420 },
      { symbol: 'NTPC', qty: 210, avgPrice: 245 },
      { symbol: 'COALINDIA', qty: 150, avgPrice: 318 },
      { symbol: 'MARUTI', qty: 6, avgPrice: 11100 },
      { symbol: 'M&M', qty: 26, avgPrice: 2590 },
      { symbol: 'ULTRACEMCO', qty: 5, avgPrice: 9850 },
    ],
    mfs: [
      { scheme: 'Parag Parikh Flexi Cap', amount: 210000 },
      { scheme: 'HDFC Mid-Cap Opportunities', amount: 135000 },
    ],
  },
};

export function runXray(
  opts: { broker: string; holdings: XrayHolding[]; mfs: MfHolding[] },
  stocks: Stock[],
  source: Source,
): XrayReport {
  const bySym = new Map(stocks.map((s) => [s.symbol, s]));
  const rows = opts.holdings.map((h) => {
    const s = bySym.get(h.symbol);
    const price = s?.price ?? h.avgPrice;
    const invested = round(h.qty * h.avgPrice);
    const value = round(h.qty * price);
    const pnl = round(value - invested);
    const pnlPct = invested ? round((pnl / invested) * 100) : 0;
    const flags: string[] = [];
    if (s) {
      if (s.profitGrowth3y < 0) flags.push(`Negative 3Y profit CAGR (${s.profitGrowth3y}%)`);
      if (s.pe > 45) flags.push(`Rich valuation at ${s.pe}x PE`);
      if (s.debtEquity > 1.5) flags.push(`High leverage (Debt/Eq ${s.debtEquity}x)`);
      if (s.proximity52 > 22) flags.push(`Deep drawdown (${s.proximity52}% below 52W high)`);
      if (s.roce < 10 && s.sector !== 'Banks') flags.push(`Sub-10% ROCE (${s.roce}%)`);
    }
    return {
      symbol: h.symbol,
      name: s?.name ?? h.symbol,
      sector: s?.sector ?? 'Other',
      qty: h.qty,
      avgPrice: h.avgPrice,
      invested,
      price,
      value,
      pnl,
      pnlPct,
      weight: 0,
      pe: s?.pe ?? 20,
      roce: s?.roce ?? 12,
      flags,
    };
  });

  const equityValue = rows.reduce((a, r) => a + r.value, 0);
  const equityInvested = rows.reduce((a, r) => a + r.invested, 0);
  const mfValue = opts.mfs.reduce((a, m) => a + m.amount, 0);
  const totalValue = round(equityValue + mfValue);
  const totalInvested = round(equityInvested + mfValue * 0.86);

  for (const r of rows) r.weight = equityValue ? round((r.value / equityValue) * 100, 1) : 0;
  rows.sort((a, b) => b.value - a.value);

  const weightedPe = equityValue ? round(rows.reduce((a, r) => a + r.pe * r.value, 0) / equityValue, 1) : 0;
  const weightedRoce = equityValue ? round(rows.reduce((a, r) => a + r.roce * r.value, 0) / equityValue, 1) : 0;

  // Sector weights and Herfindahl concentration index
  const secMap = new Map<string, number>();
  for (const r of rows) secMap.set(r.sector, (secMap.get(r.sector) ?? 0) + r.value);
  const sectors = [...secMap]
    .map(([sector, v]) => ({ sector, weight: equityValue ? round((v / equityValue) * 100, 1) : 0 }))
    .sort((a, b) => b.weight - a.weight);
  const hhi = Math.round(sectors.reduce((a, s) => a + s.weight * s.weight, 0));
  const top = sectors[0] ?? { sector: 'None', weight: 0 };
  const concLevel: XrayReport['concentration']['level'] = top.weight > 38 || hhi > 2600 ? 'Concentrated' : top.weight > 26 ? 'Watch' : 'Healthy';

  const redFlags: XrayReport['redFlags'] = [];
  for (const r of rows) {
    for (const f of r.flags) {
      redFlags.push({
        symbol: r.symbol,
        severity: f.includes('Negative') || f.includes('leverage') || f.includes('Deep') ? 'High' : 'Medium',
        flag: f,
      });
    }
  }

  // Pairwise mutual fund overlap from MF_HOLDINGS
  const overlap: XrayReport['overlap'] = [];
  for (let i = 0; i < opts.mfs.length; i++) {
    for (let j = i + 1; j < opts.mfs.length; j++) {
      const a = opts.mfs[i]!.scheme, b = opts.mfs[j]!.scheme;
      const ha = MF_HOLDINGS[a] ?? {}, hb = MF_HOLDINGS[b] ?? {};
      const common = Object.keys(ha).filter((k) => k in hb);
      const minSum = common.reduce((acc, k) => acc + Math.min(ha[k]!, hb[k]!), 0);
      const base = Math.max(1, Math.min(Object.values(ha).reduce((x, y) => x + y, 0), Object.values(hb).reduce((x, y) => x + y, 0)));
      const overlapPct = Math.min(95, Math.round((minSum / base) * 100));
      if (overlapPct > 0) overlap.push({ a, b, overlapPct, common });
    }
  }

  // Estimate annualized XIRR assuming average 14-month holding period for synced statement
  const now = new Date();
  const then = new Date(now.getTime() - 425 * 86_400_000);
  const r = xirr([{ amount: -totalInvested, date: then }, { amount: totalValue, date: now }]);
  const calcXirr = r === null ? null : round(r * 100, 1);

  const eqWt = totalValue ? round((equityValue / totalValue) * 100, 1) : 0;
  const mfWt = totalValue ? round((mfValue / totalValue) * 100, 1) : 0;
  const allocation = [
    { bucket: 'Direct Equities', weight: eqWt, target: 50 },
    { bucket: 'Mutual Funds / ETFs', weight: mfWt, target: 35 },
    { bucket: 'Debt / Gold / Cash', weight: round(Math.max(0, 100 - eqWt - mfWt), 1), target: 15 },
  ];

  const highFlags = redFlags.filter((f) => f.severity === 'High').length;
  const maxOverlap = overlap.reduce((m, o) => Math.max(m, o.overlapPct), 0);
  const health = Math.max(25, Math.min(96, Math.round(92 - highFlags * 7 - (concLevel === 'Concentrated' ? 12 : concLevel === 'Watch' ? 5 : 0) - (maxOverlap > 50 ? 9 : 0))));

  return {
    broker: opts.broker,
    holdings: rows,
    invested: totalInvested,
    value: totalValue,
    pnl: round(totalValue - totalInvested),
    xirr: calcXirr,
    weightedPe,
    weightedRoce,
    sectors,
    concentration: { level: concLevel, top: top.sector, topWeight: top.weight, hhi },
    redFlags,
    overlap,
    allocation,
    health,
    source,
  };
}
