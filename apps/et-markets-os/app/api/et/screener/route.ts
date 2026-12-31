import { handle, json, options, visitor } from '@/lib/http';
import { getUniverse } from '@/lib/quotes';
import { PRESETS, runScreener, toCsv } from '@/lib/screener';
import { updateUser } from '@/lib/store';
import { TIERS, type Stock, type Tier } from '@/lib/types';

export const OPTIONS = options;

export const GET = handle(async (request: Request) => {
  const sp = new URL(request.url).searchParams;
  const rawTier = sp.get('tier') ?? 'Amateur';
  const tier: Tier = (TIERS as readonly string[]).includes(rawTier) ? (rawTier as Tier) : 'Amateur';
  const query = sp.get('query') ?? '';
  const preset = sp.get('preset') ?? undefined;
  const sort = (sp.get('sort') as keyof Stock | null) ?? undefined;
  const dir = sp.get('dir') === 'asc' ? 'asc' : 'desc';
  const format = sp.get('format') ?? 'json';

  const { stocks, source } = await getUniverse();
  const result = runScreener(stocks, { tier, query, preset, sort, dir }, source);

  if (format === 'csv') {
    const { id, headers } = visitor(request);
    await updateUser(id, (u) => { u.profile.stats.csvExports += 1; });
    const csv = toCsv(result.rows, result.columns);
    return new Response(csv, {
      status: 200,
      headers: {
        ...headers,
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="et-markets-os-${tier.toLowerCase()}.csv"`,
        'cache-control': 'no-store',
      },
    });
  }

  return json({ ...result, presets: PRESETS });
});
