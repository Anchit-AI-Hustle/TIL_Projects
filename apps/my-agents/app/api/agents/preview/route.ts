import { AgentConfig, NewsItem, runAgent, scoreMateriality } from '@til/agent-engine';
import { SAMPLE_NEWS } from '@til/agent-engine/fixtures';
import { z } from 'zod';
import { readEnv } from '../../../../lib/env.ts';

const MAX_BYTES = 200_000;

/** A story may leave out its score; it is then worked out from its sources, price move and urgency. */
const Story = z.preprocess((value) => {
  if (!value || typeof value !== 'object' || 'materialityScore' in value) return value;
  const signals = NewsItem.pick({ sourceCount: true, movePercent: true, isBreaking: true }).safeParse(value);
  return signals.success ? { ...value, materialityScore: scoreMateriality(signals.data) } : value;
}, NewsItem.extend({ headline: z.string().min(1).max(500), body: z.string().max(20_000) }));

const Body = z.object({ agent: AgentConfig, stories: z.array(Story).min(1).max(20).default(SAMPLE_NEWS) });

const fail = (status: number, error: string, issues?: unknown) => Response.json({ error, issues }, { status });

/** Shows what an agent would send, and why it stays quiet. Stores and sends nothing. */
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return fail(413, 'Request is too large');
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return fail(400, 'Request is not valid JSON'); }
  const body = Body.safeParse(json);
  if (!body.success) return fail(400, 'Check the agent settings', body.error.issues.slice(0, 10).map((i) => ({ path: i.path.join('.'), message: i.message })));

  const { agent, stories } = body.data;
  const baseUrl = readEnv().ASSISTANT_BASE_URL;
  const results = await Promise.all(stories.map(async (story) => ({
    storyId: story.id,
    headline: story.headline,
    materialityScore: story.materialityScore,
    ...(await runAgent({ id: 'preview', config: agent }, story, { baseUrl })),
  })));
  return Response.json({ sent: results.filter((r) => r.outcome === 'send').length, results });
}
