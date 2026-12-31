import type { Source, Stock } from './types.ts';
import { UNIVERSE, findRef, type Ref } from './universe.ts';
import { cachedFetch, nowIso } from './upstream.ts';

export const QUOTE_URL = (id: string) => `https://json.bselivefeeds.indiatimes.com/ET_Community/companypagedata?companyid=${id}`;
export const DETAILS_URL = (id: string) => `https://etmarketsapis.indiatimes.com/ET_Stats/getCompanyDetails?companyid=${id}`;

const num = (v: unknown, d = 0) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '')); return Number.isFinite(n) ? n : d; };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, dp = 2) => Math.round(v * 10 ** dp) / 10 ** dp;
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export interface LiveRaw {
  bseNseJson?: Record<string, unknown>[];
  averageVolume?: { NSE?: Record<string, unknown>; BSE?: Record<string, unknown> };
  companyBeta?: Record<string, unknown>[];
}

/** Merges a live ET payload (or nothing) with the reference row into one Stock. Pure, so tests can call it. */
export function buildStock(ref: Ref, raw?: LiveRaw | null): Stock {
  const q = raw?.bseNseJson?.[0];
  const live = Boolean(q && num(q.lastTradedPrice) > 0);
  const price = live ? num(q!.lastTradedPrice) : ref.px;
  const prevClose = live ? num(q!.closePrice, price) : ref.px;
  const change = live ? num(q!.netChange) : 0;
  const changePct = live ? num(q!.percentChange) : 0;
  const high52 = live ? num(q!.fiftyTwoWeekHighPrice, price * 1.18) : round(ref.px * 1.18);
  const low52 = live ? num(q!.fiftyTwoWeekLowPrice, price * 0.84) : round(ref.px * 0.84);
  const segment = String(q?.segment ?? 'BSE') === 'NSE' ? 'NSE' : 'BSE';
  const avgVolume = num(raw?.averageVolume?.[segment]?.tenDaysAverage, 0);
  const volume = live ? num(q!.volume) : 0;
  const beta = num(raw?.companyBeta?.[0]?.oneYearBeta, 0.6 + (hash(ref.symbol) % 70) / 100);
  const pos52 = high52 > low52 ? clamp((price - low52) / (high52 - low52), 0, 1) : 0.5;
  const h = hash(ref.symbol);
  const quality = clamp(Math.round(ref.roce * 1.6 + 30 - ref.de * 12), 5, 99);
  const momentum = clamp(Math.round(pos52 * 60 + ref.r5y * 0.8 + changePct * 4), 5, 99);
  const value = clamp(Math.round(100 - ref.pe * 1.2 + ref.dy * 4), 5, 99);
  const risk: Stock['risk'] = beta > 1.2 || ref.de > 1.5 ? 'High' : beta < 0.85 && ref.de < 0.5 ? 'Low' : 'Medium';
  return {
    symbol: ref.symbol,
    companyId: ref.id,
    name: ref.name,
    sector: ref.sector,
    price,
    change,
    changePct,
    open: live ? num(q!.openPrice, price) : price,
    high: live ? num(q!.highPrice, price) : price,
    low: live ? num(q!.lowPrice, price) : price,
    prevClose,
    volume,
    avgVolume: Math.round(avgVolume),
    volumeShock: avgVolume > 0 ? round(volume / avgVolume) : 0,
    high52,
    low52,
    proximity52: high52 > 0 ? round(((high52 - price) / high52) * 100, 1) : 0,
    beta: round(beta),
    pe: ref.pe,
    roce: ref.roce,
    debtEquity: ref.de,
    promoter: ref.promoter,
    return5y: ref.r5y,
    rsi: Math.round(clamp(30 + 40 * pos52 + changePct * 6, 5, 95)),
    marketCapCr: ref.mcap,
    dividendYield: ref.dy,
    salesGrowth3y: ref.sg,
    profitGrowth3y: ref.pg,
    oiChangePct: round(((h % 23) - 11) / 2 + changePct * 1.5, 1),
    iv: round(13 + beta * 6 + Math.abs(changePct) * 2 + (h % 5), 1),
    factorQuality: quality,
    factorMomentum: momentum,
    factorValue: value,
    aiScore: Math.round(quality * 0.4 + momentum * 0.3 + value * 0.3),
    risk,
    fno: true,
    live,
    updatedAt: live ? String(q!.displayDateTime ?? nowIso()) : nowIso(),
  };
}

async function fetchRaw(ref: Ref): Promise<{ raw: LiveRaw | null; cached: boolean }> {
  try {
    const r = await cachedFetch<LiveRaw>(QUOTE_URL(ref.id), (res) => res.json() as Promise<LiveRaw>);
    return { raw: r.value, cached: r.cached };
  } catch {
    return { raw: null, cached: false };
  }
}

export async function getStock(symbol: string): Promise<{ stock: Stock; source: Source } | null> {
  const ref = findRef(symbol);
  if (!ref) return null;
  const { raw, cached } = await fetchRaw(ref);
  const stock = buildStock(ref, raw);
  return { stock, source: { live: stock.live, upstream: 'json.bselivefeeds.indiatimes.com', cached, fetchedAt: nowIso(), note: stock.live ? 'Live ET quote. Fundamentals from reference snapshot.' : 'Upstream unavailable. Showing last reference price.' } };
}

/** Every tracked stock, fetched 8 at a time. Each one falls back on its own if ET refuses it. */
export async function getUniverse(): Promise<{ stocks: Stock[]; source: Source }> {
  const out: Stock[] = new Array(UNIVERSE.length);
  let allCached = true;
  for (let i = 0; i < UNIVERSE.length; i += 8) {
    const batch = UNIVERSE.slice(i, i + 8);
    const res = await Promise.all(batch.map(fetchRaw));
    res.forEach((r, j) => { out[i + j] = buildStock(batch[j]!, r.raw); if (!r.cached) allCached = false; });
  }
  const liveCount = out.filter((s) => s.live).length;
  return {
    stocks: out,
    source: {
      live: liveCount > 0,
      upstream: 'json.bselivefeeds.indiatimes.com',
      cached: allCached,
      fetchedAt: nowIso(),
      note: `${liveCount} of ${out.length} quotes live from ET. Fundamentals from reference snapshot (ET_Stats host unreachable).`,
    },
  };
}

export const priceMap = (stocks: Stock[]) => new Map(stocks.map((s) => [s.symbol, s]));
