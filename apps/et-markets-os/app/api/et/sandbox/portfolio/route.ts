import { holdingsFrom, portfolioXirr, round } from '@/lib/finance';
import { handle, json, options, visitor } from '@/lib/http';
import { getUniverse, priceMap } from '@/lib/quotes';
import { getUser } from '@/lib/store';
import type { SandboxPortfolio } from '@/lib/types';

export const OPTIONS = options;

export const GET = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const [user, { stocks, source }] = await Promise.all([getUser(id), getUniverse()]);
  const map = priceMap(stocks);
  const holdings = holdingsFrom(user.sandbox.trades, (sym) => map.get(sym));
  const invested = round(holdings.reduce((a, h) => a + h.invested, 0));
  const currentValue = round(holdings.reduce((a, h) => a + h.value, 0));
  const pnl = round(currentValue - invested);
  const pnlPct = invested ? round((pnl / invested) * 100) : 0;
  const xirr = portfolioXirr(user.sandbox.trades, currentValue);

  const payload: SandboxPortfolio = {
    cash: user.sandbox.cash,
    startingCash: user.sandbox.startingCash,
    holdings,
    trades: [...user.sandbox.trades].reverse().slice(0, 40),
    sips: user.sandbox.sips,
    invested,
    currentValue,
    pnl,
    pnlPct,
    xirr,
    source,
  };
  return json(payload, { headers });
});
