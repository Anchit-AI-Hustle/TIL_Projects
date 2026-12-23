import { AgentConfig } from '@til/agent-engine';
import { ensureVisitor, handle, HttpError, readBody, readVisitor } from '../../../lib/http.ts';
import { getStore, MAX_AGENTS, type StoredAgent } from '../../../lib/store.ts';

const publicAgent = ({ userId: _, ...agent }: StoredAgent) => agent;

export const GET = handle(async (request: Request) => {
  const visitor = readVisitor(request);
  return Response.json({ agents: visitor ? (await getStore().listAgents(visitor)).map(publicAgent) : [] });
});

export const POST = handle(async (request: Request) => {
  const config = await readBody(request, AgentConfig, 'Check the agent settings');
  const visitor = ensureVisitor(request);
  const agent = await getStore().createAgent(visitor.id, config);
  if (!agent) throw new HttpError(409, `You can keep ${MAX_AGENTS} agents. Delete one to add another.`);
  return Response.json({ agent: publicAgent(agent) }, { status: 201, headers: visitor.headers });
});
