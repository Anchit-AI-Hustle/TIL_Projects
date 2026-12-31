import type { Holding, Trade } from './types.ts';

export interface Flow { amount: number; date: Date }

const DAY = 86_400_000;

/** Annualised internal rate of return for irregular cash flows. Newton first, bisection if it wanders. */
export function xirr(flows: Flow[]): number | null {
  if (flows.length < 2) return null;
  if (!flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) return null;
  const t0 = Math.min(...flows.map((f) => f.date.getTime()));
  const yrs = flows.map((f) => (f.date.getTime() - t0) / (365 * DAY));
  if (Math.max(...yrs) < 1 / 365) return null;
  const npv = (r: number) => flows.reduce((s, f, i) => s + f.amount / (1 + r) ** yrs[i]!, 0);
  const dnpv = (r: number) => flows.reduce((s, f, i) => s - (yrs[i]! * f.amount) / (1 + r) ** (yrs[i]! + 1), 0);
  let r = 0.1;
  for (let i = 0; i < 60; i++) {
    const v = npv(r), d = dnpv(r);
    if (!Number.isFinite(v) || !Number.isFinite(d) || d === 0) break;
    const next = r - v / d;
    if (next <= -0.9999 || !Number.isFinite(next)) break;
    if (Math.abs(next - r) < 1e-9) return next;
    r = next;
  }
  let lo = -0.9999, hi = 100;
  let flo = npv(lo), fhi = npv(hi);
  if (Math.sign(flo) === Math.sign(fhi)) return null;
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2, fm = npv(mid);
    if (Math.abs(fm) < 1e-7 || hi - lo < 1e-10) return mid;
    if (Math.sign(fm) === Math.sign(flo)) { lo = mid; flo = fm; } else { hi = mid; fhi = fm; }
  }
  return (lo + hi) / 2;
}

/** Average-cost holdings from a trade log. Sells reduce quantity at the running average cost. */
export function holdingsFrom(trades: Trade[], quote: (symbol: string) => { price: number; name: string; sector: string } | undefined): Holding[] {
  const book = new Map<string, { qty: number; cost: number }>();
  for (const t of [...trades].sort((a, b) => a.at.localeCompare(b.at))) {
    const h = book.get(t.symbol) ?? { qty: 0, cost: 0 };
    if (t.side === 'BUY') { h.qty += t.qty; h.cost += t.qty * t.price; }
    else if (h.qty > 0) { const avg = h.cost / h.qty; const q = Math.min(t.qty, h.qty); h.qty -= q; h.cost -= q * avg; }
    book.set(t.symbol, h);
  }
  const out: Holding[] = [];
  for (const [symbol, h] of book) {
    if (h.qty <= 1e-9) continue;
    const q = quote(symbol);
    const price = q?.price ?? h.cost / h.qty;
    const value = h.qty * price;
    out.push({
      symbol, name: q?.name ?? symbol, sector: q?.sector ?? 'Other',
      qty: round(h.qty, 4), avgPrice: round(h.cost / h.qty), invested: round(h.cost), price, value: round(value),
      pnl: round(value - h.cost), pnlPct: h.cost ? round(((value - h.cost) / h.cost) * 100) : 0,
    });
  }
  return out.sort((a, b) => b.value - a.value);
}

export function portfolioXirr(trades: Trade[], currentValue: number, now = new Date()): number | null {
  const flows: Flow[] = trades.map((t) => ({ amount: (t.side === 'BUY' ? -1 : 1) * t.qty * t.price, date: new Date(t.at) }));
  if (currentValue > 0) flows.push({ amount: currentValue, date: now });
  const r = xirr(flows);
  return r === null ? null : round(r * 100);
}

/**
 * Backfilled monthly SIP instalments. Past prices are reconstructed from the live price and the
 * stock's 5Y CAGR with a fixed wobble, so the same SIP always produces the same history.
 */
export function sipInstalments(opts: { symbol: string; amount: number; months: number; livePrice: number; cagrPct: number; now?: Date; idPrefix: string }): Trade[] {
  const now = opts.now ?? new Date();
  const g = 1 + opts.cagrPct / 100;
  const out: Trade[] = [];
  const seed = [...opts.symbol].reduce((h, c) => h + c.charCodeAt(0), 0);
  for (let k = opts.months - 1; k >= 0; k--) {
    const date = new Date(now.getTime() - k * 30.44 * DAY);
    const yearsBack = (k * 30.44) / 365;
    const wobble = 1 + Math.sin(seed + k * 1.7) * 0.04;
    const price = round((opts.livePrice / g ** yearsBack) * (k === 0 ? 1 : wobble));
    out.push({ id: `${opts.idPrefix}-${k}`, symbol: opts.symbol, side: 'BUY', qty: round(opts.amount / price, 4), price, at: date.toISOString(), kind: 'sip' });
  }
  return out;
}

/** Plain SIP future-value projection used by the Academy calculator. */
export function sipFutureValue(monthly: number, annualPct: number, years: number) {
  const i = annualPct / 100 / 12, n = Math.round(years * 12);
  const fv = i === 0 ? monthly * n : monthly * (((1 + i) ** n - 1) / i) * (1 + i);
  return { invested: monthly * n, value: round(fv), gain: round(fv - monthly * n) };
}

export function round(v: number, dp = 2) { return Math.round(v * 10 ** dp) / 10 ** dp; }
