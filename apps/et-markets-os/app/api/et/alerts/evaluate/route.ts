import { z } from 'zod';
import { evaluateAlerts } from '@/lib/alerts';
import { buildFeed, fetchRaw } from '@/lib/feed';
import { handle, json, options, readBody, visitor } from '@/lib/http';
import { getUniverse } from '@/lib/quotes';
import { getUser, updateUser } from '@/lib/store';

export const OPTIONS = options;

const EvalBody = z.object({ simulateId: z.string().optional() }).optional();

export const POST = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const body = (await readBody(request, EvalBody)) ?? {};
  const user = await getUser(id);
  const [{ stocks, source }, { items: rawFeed }] = await Promise.all([getUniverse(), fetchRaw()]);
  const feed = buildFeed(rawFeed, {
    tier: user.profile.tier,
    mode: user.profile.mode,
    assets: user.profile.assets,
    stocks,
    watchlist: user.profile.watchlist,
  });

  const fires = evaluateAlerts(user.alerts, stocks, feed, { simulateId: body.simulateId });

  if (fires.length) {
    await updateUser(id, (u) => {
      for (const f of fires) {
        const rule = u.alerts.find((a) => a.id === f.alertId);
        if (rule) {
          rule.lastFired = f.at;
          rule.fireCount += 1;
        }
      }
      u.fires = [...fires, ...u.fires].slice(0, 40);
      u.profile.stats.alertsFired += fires.length;
    });
  }

  return json({ fired: fires.length, fires, source }, { headers });
});
