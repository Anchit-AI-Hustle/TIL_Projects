import { z } from 'zod';
import { handle, json, options, readBody, visitor } from '@/lib/http';
import { getUser, updateUser } from '@/lib/store';
import { ASSETS, MODES, TIERS } from '@/lib/types';

export const OPTIONS = options;

const ProfilePatch = z.object({
  onboarded: z.boolean().optional(),
  name: z.string().max(60).optional(),
  tier: z.enum(TIERS).optional(),
  mode: z.enum(MODES).optional(),
  assets: z.array(z.enum(ASSETS)).optional(),
  plan: z.enum(['Free', 'Pro']).optional(),
  startTrial: z.boolean().optional(),
  researchMode: z.boolean().optional(),
  watchlist: z.array(z.string().max(24)).max(30).optional(),
  toggleWatchlist: z.string().max(24).optional(),
  completeLesson: z.string().max(32).optional(),
  notifications: z.object({
    marketOpenClose: z.boolean().optional(),
    minorIndexMoves: z.boolean().optional(),
    fnoPromos: z.boolean().optional(),
    watchlistMoves: z.boolean().optional(),
    earningsAlerts: z.boolean().optional(),
    agentAlerts: z.boolean().optional(),
    dailyBriefs: z.boolean().optional(),
    quietHours: z.boolean().optional(),
  }).optional(),
});

export const GET = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const user = await getUser(id);
  return json({ profile: user.profile, xray: user.xray }, { headers });
});

export const POST = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const body = await readBody(request, ProfilePatch);
  const profile = await updateUser(id, (u) => {
    const p = u.profile;
    if (body.onboarded !== undefined) p.onboarded = body.onboarded;
    if (body.name !== undefined) p.name = body.name.trim();
    if (body.tier !== undefined) p.tier = body.tier;
    if (body.mode !== undefined) p.mode = body.mode;
    if (body.assets !== undefined) p.assets = body.assets;
    if (body.researchMode !== undefined) p.researchMode = body.researchMode;
    if (body.plan !== undefined) {
      p.plan = body.plan;
      if (body.plan === 'Free') p.trialEndsAt = null;
    }
    if (body.startTrial) {
      p.plan = 'Pro';
      p.trialEndsAt = new Date(Date.now() + 14 * 86_400_000).toISOString();
    }
    if (body.watchlist !== undefined) p.watchlist = [...new Set(body.watchlist.map((s) => s.toUpperCase()))];
    if (body.toggleWatchlist) {
      const sym = body.toggleWatchlist.toUpperCase();
      p.watchlist = p.watchlist.includes(sym) ? p.watchlist.filter((s) => s !== sym) : [...p.watchlist, sym];
    }
    if (body.notifications) {
      p.notifications = { ...p.notifications, ...body.notifications };
    }
    if (body.completeLesson) {
      if (!p.learning.completed.includes(body.completeLesson)) {
        p.learning.completed.push(body.completeLesson);
        p.stats.conceptsLearned = p.learning.completed.length;
      }
      const today = new Date().toISOString().slice(0, 10);
      if (p.learning.lastActive !== today) {
        p.learning.streak += 1;
        p.learning.lastActive = today;
        p.learning.history = [...p.learning.history, today].slice(-30);
      }
    }
    return p;
  });
  return json({ profile }, { headers });
});
