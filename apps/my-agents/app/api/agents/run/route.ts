import { createHash, timingSafeEqual } from 'node:crypto';
import { SAMPLE_NEWS } from '@til/agent-engine/fixtures';
import { z } from 'zod';
import { makeDeliver } from '../../../../lib/deliver.ts';
import { readEnv } from '../../../../lib/env.ts';
import { handle, HttpError, readBody, readVisitor, Story } from '../../../../lib/http.ts';
import { runAgentOnStories, type RunReport } from '../../../../lib/run.ts';
import { isDue } from '../../../../lib/schedule.ts';
import { getStore } from '../../../../lib/store.ts';
import { makeWriter } from '../../../../lib/writer.ts';

const NEWS_WINDOW_MS = 48 * 3_600_000;
const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * Two callers. A visitor runs their own active agents on the sample stories,
 * always simulated. A scheduler with CRON_SECRET runs every due agent on real
 * stories, and can post new ones in the same call.
 */
export const POST = handle(async (request: Request) => {
  const authorization = request.headers.get('authorization');
  return authorization === null ? visitorRun(request) : scheduledRun(request, authorization);
});

async function visitorRun(request: Request) {
  const { agentId } = await readBody(request, z.object({ agentId: z.uuid().optional() }), 'Check the request');
  const visitor = readVisitor(request);
  const store = getStore();
  const agents = visitor ? (await store.listAgents(visitor)).filter((a) => (agentId ? a.id === agentId : a.isActive)) : [];
  if (!agents.length) throw new HttpError(404, agentId ? 'That agent no longer exists' : 'You have no active agents');
  const env = readEnv();
  await store.saveNews(SAMPLE_NEWS);
  const runs: RunReport[] = [];
  for (const agent of agents) runs.push(await runAgentOnStories(store, agent, SAMPLE_NEWS, { baseUrl: env.ASSISTANT_BASE_URL, deliver: makeDeliver(env), now: new Date() }));
  return Response.json({ checked: SAMPLE_NEWS.length, runs });
}

async function scheduledRun(request: Request, authorization: string) {
  const env = readEnv();
  if (!env.CRON_SECRET || !timingSafeEqual(digest(authorization), digest(`Bearer ${env.CRON_SECRET}`))) throw new HttpError(401, 'Not allowed');
  const { stories } = await readBody(request, z.object({ stories: z.array(Story).max(200).default([]) }), 'Check the stories', 5_000_000);
  const store = getStore();
  const now = new Date();
  await store.saveNews(stories);
  const news = await store.recentNews(new Date(now.getTime() - NEWS_WINDOW_MS));
  const writer = env.ANTHROPIC_API_KEY && env.ALERT_MODEL ? makeWriter(env.ANTHROPIC_API_KEY, env.ALERT_MODEL) : undefined;
  const options = { baseUrl: env.ASSISTANT_BASE_URL, deliver: makeDeliver(env), writer, now };

  const summary = { checked: news.length, agents: 0, messages: 0, failedAgents: 0 };
  for (const agent of await store.activeAgents()) {
    if (!isDue(agent, now)) continue;
    summary.agents += 1;
    try {
      // An instant agent only alerts on news from after it was created.
      const fresh = agent.config.cadence.type === 'digest' ? news : news.filter((n) => n.publishedAt >= agent.createdAt);
      summary.messages += (await runAgentOnStories(store, agent, fresh, options)).messages.length;
      if (agent.config.cadence.type === 'digest') await store.markRun(agent.id, now);
    } catch (error) {
      summary.failedAgents += 1; // One broken agent must not stop the rest.
      console.error(`Agent ${agent.id} failed:`, error);
    }
  }
  return Response.json(summary);
}
