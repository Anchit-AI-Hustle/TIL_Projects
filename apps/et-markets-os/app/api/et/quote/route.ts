import { handle, HttpError, json, options } from '@/lib/http';
import { getStock } from '@/lib/quotes';
import { buildStockIQ, chartPattern } from '@/lib/stockiq';

export const OPTIONS = options;

export const GET = handle(async (request: Request) => {
  const symbol = new URL(request.url).searchParams.get('symbol')?.trim() || 'RELIANCE';
  const found = await getStock(symbol);
  if (!found) throw new HttpError(404, `Unknown symbol: ${symbol}`);
  return json({
    stock: found.stock,
    stockIQ: buildStockIQ(found.stock),
    pattern: chartPattern(found.stock),
    source: found.source,
  });
});
