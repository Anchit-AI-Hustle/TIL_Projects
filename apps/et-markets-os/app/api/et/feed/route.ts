import { buildFeed, fetchRaw } from '@/lib/feed';
import { handle, json, options, visitor } from '@/lib/http';
import { getUniverse } from '@/lib/quotes';
import { getUser } from '@/lib/store';
import { ASSETS, MODES, TIERS, type Asset, type Mode, type Tier } from '@/lib/types';

export const OPTIONS = options;

export const GET = handle(async (request: Request) => {
  const sp = new URL(request.url).searchParams;
  const { id, headers } = visitor(request);
  const user = await getUser(id);

  const rawTier = sp.get('tier') ?? user.profile.tier;
  const tier: Tier = (TIERS as readonly string[]).includes(rawTier) ? (rawTier as Tier) : user.profile.tier;
  const rawMode = sp.get('mode') ?? user.profile.mode;
  const mode: Mode = (MODES as readonly string[]).includes(rawMode) ? (rawMode as Mode) : user.profile.mode;
  const rawAssets = sp.get('assets');
  const assets: Asset[] = rawAssets
    ? rawAssets.split(',').map((a) => a.trim()).filter((a): a is Asset => (ASSETS as readonly string[]).includes(a))
    : user.profile.assets;

  const [{ items: rawItems, source }, { stocks }] = await Promise.all([fetchRaw(), getUniverse()]);
  const items = buildFeed(rawItems, { tier, mode, assets, stocks, watchlist: user.profile.watchlist });

  return json({ tier, mode, assets, count: items.length, items: items.slice(0, 30), source }, { headers });
});
