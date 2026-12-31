import { handle, json, options } from '@/lib/http';
import { getStock } from '@/lib/quotes';
import { userCount } from '@/lib/store';
import { cacheSize, metrics, nowIso, TTL_MS } from '@/lib/upstream';

export const OPTIONS = options;

export const GET = handle(async (request: Request) => {
  const probe = new URL(request.url).searchParams.get('probe') !== '0';
  let quoteLive: boolean | null = null;
  if (probe) {
    const q = await getStock('RELIANCE');
    quoteLive = Boolean(q?.stock.live);
  }
  return json({
    ok: true,
    service: 'et-markets-os',
    time: nowIso(),
    quoteLive,
    cache: { size: cacheSize(), ttlMs: TTL_MS, hits: metrics.hits, misses: metrics.misses },
    upstream: { ok: metrics.upstreamOk, fail: metrics.upstreamFail, lastError: metrics.lastError, hosts: metrics.hosts },
    storage: { kind: 'json-file', visitors: await userCount() },
  });
});
