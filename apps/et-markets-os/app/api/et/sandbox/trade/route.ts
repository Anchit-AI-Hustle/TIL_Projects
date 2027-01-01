import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { holdingsFrom, portfolioXirr, round, sipInstalments } from '@/lib/finance';
import { handle, HttpError, json, options, readBody, visitor } from '@/lib/http';
import { getStock, getUniverse, priceMap } from '@/lib/quotes';
import { getUser, STARTING_CASH, updateUser } from '@/lib/store';
import type { SandboxPortfolio, Sip, Source, Trade } from '@/lib/types';

export const OPTIONS = options;

const TradeBody = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('trade'),
    symbol: z.string().min(1).max(24),
    side: z.enum(['BUY', 'SELL']),
    qty: z.number().positive().max(100_000),
  }),
  z.object({
    action: z.literal('sip'),
    symbol: z.string().min(1).max(24),
    amount: z.number().min(500).max(500_000),
    months: z.number().int().min(1).max(36).default(12),
  }),
  z.object({ action: z.literal('reset') }),
]);

async function buildPortfolio(sandbox: { cash: number; startingCash: number; trades: Trade[]; sips: Sip[] }, fallbackSource: Source): Promise<SandboxPortfolio> {
  const { stocks, source } = await getUniverse();
  const map = priceMap(stocks);
  const holdings = holdingsFrom(sandbox.trades, (sym) => map.get(sym));
  const invested = round(holdings.reduce((a, h) => a + h.invested, 0));
  const currentValue = round(holdings.reduce((a, h) => a + h.value, 0));
  const pnl = round(currentValue - invested);
  const pnlPct = invested ? round((pnl / invested) * 100) : 0;
  return {
    cash: sandbox.cash,
    startingCash: sandbox.startingCash,
    holdings,
    trades: [...sandbox.trades].reverse().slice(0, 40),
    sips: sandbox.sips,
    invested,
    currentValue,
    pnl,
    pnlPct,
    xirr: portfolioXirr(sandbox.trades, currentValue),
    source: source ?? fallbackSource,
  };
}

export const GET = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const user = await getUser(id);
  return json({ trades: user.sandbox.trades, sips: user.sandbox.sips, cash: user.sandbox.cash }, { headers });
});

export const POST = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const body = await readBody(request, TradeBody);

  if (body.action === 'reset') {
    const sandbox = await updateUser(id, (u) => {
      u.sandbox = { cash: STARTING_CASH, startingCash: STARTING_CASH, trades: [], sips: [] };
      return u.sandbox;
    });
    const portfolio = await buildPortfolio(sandbox, { live: true, upstream: 'reset', cached: true, fetchedAt: new Date().toISOString() });
    return json({ ok: true, cash: STARTING_CASH, portfolio }, { headers });
  }

  const found = await getStock(body.symbol);
  if (!found) throw new HttpError(404, `Unknown symbol: ${body.symbol}`);
  const s = found.stock;

  if (body.action === 'trade') {
    const cost = round(s.price * body.qty);
    const trade: Trade = {
      id: randomUUID(),
      symbol: s.symbol,
      side: body.side,
      qty: body.qty,
      price: s.price,
      at: new Date().toISOString(),
      kind: 'trade',
    };
    const res = await updateUser(id, (u) => {
      if (body.side === 'BUY') {
        if (u.sandbox.cash < cost) throw new HttpError(400, `Insufficient virtual cash. Need Rs ${cost.toLocaleString('en-IN')}, available Rs ${u.sandbox.cash.toLocaleString('en-IN')}.`);
        u.sandbox.cash = round(u.sandbox.cash - cost);
      } else {
        const owned = u.sandbox.trades.filter((t) => t.symbol === s.symbol).reduce((a, t) => a + (t.side === 'BUY' ? t.qty : -t.qty), 0);
        if (owned + 1e-6 < body.qty) throw new HttpError(400, `You only hold ${round(owned, 4)} shares of ${s.symbol}.`);
        u.sandbox.cash = round(u.sandbox.cash + cost);
      }
      u.sandbox.trades.push(trade);
      return { cash: u.sandbox.cash, trade, sandbox: { ...u.sandbox, trades: [...u.sandbox.trades], sips: [...u.sandbox.sips] } };
    });
    const portfolio = await buildPortfolio(res.sandbox, found.source);
    return json({ cash: res.cash, trade: res.trade, portfolio, source: found.source }, { status: 201, headers });
  }

  // Virtual SIP with deterministic backfilled monthly instalments
  const totalCost = round(body.amount * body.months);
  const sipId = randomUUID();
  const instalments = sipInstalments({
    symbol: s.symbol,
    amount: body.amount,
    months: body.months,
    livePrice: s.price,
    cagrPct: s.return5y,
    idPrefix: `sip-${sipId.slice(0, 8)}`,
  });
  const sip: Sip = {
    id: sipId,
    symbol: s.symbol,
    amount: body.amount,
    months: body.months,
    startedAt: instalments[0]!.at,
  };
  const res = await updateUser(id, (u) => {
    if (u.sandbox.cash < totalCost) throw new HttpError(400, `Insufficient virtual cash for ${body.months}x Rs ${body.amount.toLocaleString('en-IN')} SIP (need Rs ${totalCost.toLocaleString('en-IN')}).`);
    u.sandbox.cash = round(u.sandbox.cash - totalCost);
    u.sandbox.sips.push(sip);
    u.sandbox.trades.push(...instalments);
    const today = new Date().toISOString().slice(0, 10);
    if (u.profile.learning.lastActive !== today) {
      u.profile.learning.streak += 1;
      u.profile.learning.lastActive = today;
    }
    return { cash: u.sandbox.cash, sip, instalments: instalments.length, sandbox: { ...u.sandbox, trades: [...u.sandbox.trades], sips: [...u.sandbox.sips] } };
  });
  const portfolio = await buildPortfolio(res.sandbox, found.source);
  return json({ cash: res.cash, sip: res.sip, instalments: res.instalments, portfolio, source: found.source }, { status: 201, headers });
});
