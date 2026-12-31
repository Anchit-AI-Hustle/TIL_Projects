/** Upstream fetch with browser headers, a TTL cache and metrics for /api/et/health. */

const HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  accept: 'application/json, text/xml, application/rss+xml, */*',
  'accept-language': 'en-IN,en;q=0.9',
  referer: 'https://economictimes.indiatimes.com/markets',
  origin: 'https://economictimes.indiatimes.com',
};

export const TTL_MS = 45_000;

interface Entry { at: number; value: unknown }
const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

export const metrics = {
  hits: 0,
  misses: 0,
  upstreamOk: 0,
  upstreamFail: 0,
  lastError: null as string | null,
  hosts: {} as Record<string, { ok: number; fail: number; lastStatus: number | null; lastAt: string | null }>,
};

function track(url: string, status: number | null, ok: boolean) {
  const host = new URL(url).host;
  const h = (metrics.hosts[host] ??= { ok: 0, fail: 0, lastStatus: null, lastAt: null });
  h.lastStatus = status;
  h.lastAt = new Date().toISOString();
  if (ok) { h.ok++; metrics.upstreamOk++; } else { h.fail++; metrics.upstreamFail++; }
}

export interface Fetched<T> { value: T; cached: boolean }

/** Fetches and parses a URL once per TTL. Concurrent callers share one request. Throws on failure. */
export async function cachedFetch<T>(url: string, parse: (res: Response) => Promise<T>, ttl = TTL_MS, timeoutMs = 6000): Promise<Fetched<T>> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttl) { metrics.hits++; return { value: hit.value as T, cached: true }; }
  metrics.misses++;
  const running = inflight.get(url);
  if (running) return { value: (await running) as T, cached: true };
  const job = (async () => {
    let status: number | null = null;
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' });
      status = res.status;
      if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
      const value = await parse(res);
      cache.set(url, { at: Date.now(), value });
      track(url, status, true);
      return value;
    } catch (error) {
      track(url, status, false);
      metrics.lastError = error instanceof Error ? error.message : String(error);
      if (hit) return hit.value; // serve stale rather than nothing
      throw error;
    } finally {
      inflight.delete(url);
    }
  })();
  inflight.set(url, job);
  return { value: (await job) as T, cached: false };
}

export const cacheSize = () => cache.size;

export const nowIso = () => new Date().toISOString();
