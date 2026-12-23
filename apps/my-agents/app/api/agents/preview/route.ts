import { AgentConfig, runBatch } from '@til/agent-engine';
import { SAMPLE_NEWS } from '@til/agent-engine/fixtures';
import { z } from 'zod';
import { readEnv } from '../../../../lib/env.ts';
import { handle, readBody, Story } from '../../../../lib/http.ts';

const Body = z.object({ agent: AgentConfig, stories: z.array(Story).min(1).max(20).default(SAMPLE_NEWS) });

/** Shows what an agent would send, and why it stays quiet. Stores and sends nothing. */
export const POST = handle(async (request: Request) => {
  const { agent, stories } = await readBody(request, Body, 'Check the agent settings');
  const { results, outgoing } = await runBatch({ id: 'preview', config: agent }, stories, { baseUrl: readEnv().ASSISTANT_BASE_URL });
  return Response.json({
    sent: results.filter((r) => r.result.outcome === 'send').length,
    outgoing,
    results: results.map(({ item, result }) => ({ storyId: item.id, headline: item.headline, materialityScore: item.materialityScore, ...result })),
  });
});
