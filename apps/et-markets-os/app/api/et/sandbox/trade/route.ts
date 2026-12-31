import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { round, sipInstalments } from '@/lib/finance';
import { handle, HttpError, json, options, readBody, visitor } from '@/lib/http';
import { getStock } from '@/lib/quotes';
import { getUser, STARTING_CASH, updateUser } from '@/lib/store';
import type { Sip, Trade } from '@/lib/types';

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

export const GET = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const user = await getUser(id);
  return json({ trades: user.sandbox.trades, sips: user.sandbox.sips, cash: user.sandbox.cash }, { headers });
});

export const POST = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const body = await readBody(request, TradeBody);

  if (body.action === 'reset') {
    await updateUser(id, (u) => {
      u.sandbox = { cash: STARTING_CASH, startingCash: STARTING_CASH, trades: [], sips: [] };
    });
    return json({ ok: true, cash: STARTING_CASH }, { headers });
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
      return { cash: u.sandbox.cash, trade };
    });
    return json({ ...res, source: found.source }, { status: 201, headers });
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
    // Reward discipline streak for starting a virtual SIP
    const today = new Date().toISOString().slice(0, 10);
    if (u.profile.learning.lastActive !== today) {
      u.profile.learning.streak += 1;
      u.profile.learning.lastActive = today;
    }
    return { cash: u.sandbox.cash, sip, instalments: instalments.length };
  });
  return json({ ...res, source: found.source }, { status: 201, headers });
});
