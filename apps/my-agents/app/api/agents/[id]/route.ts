import { AgentConfig } from '@til/agent-engine';
import { z } from 'zod';
import { handle, HttpError, isId, readBody, readVisitor } from '../../../../lib/http.ts';
import { getStore } from '../../../../lib/store.ts';

type Context = { params: Promise<{ id: string }> };
const Patch = z.object({ config: AgentConfig.optional(), isActive: z.boolean().optional() })
  .refine((p) => p.config !== undefined || p.isActive !== undefined, 'Nothing to change');

async function target(request: Request, { params }: Context) {
  const { id } = await params;
  const visitor = readVisitor(request);
  if (!visitor || !isId(id)) throw new HttpError(404, 'That agent no longer exists');
  return { id, visitor };
}

export const PUT = handle(async (request: Request, context: Context) => {
  const { id, visitor } = await target(request, context);
  const agent = await getStore().updateAgent(visitor, id, await readBody(request, Patch, 'Check the agent settings'));
  if (!agent) throw new HttpError(404, 'That agent no longer exists');
  const { userId: _, ...rest } = agent;
  return Response.json({ agent: rest });
});

export const DELETE = handle(async (request: Request, context: Context) => {
  const { id, visitor } = await target(request, context);
  if (!(await getStore().deleteAgent(visitor, id))) throw new HttpError(404, 'That agent no longer exists');
  return new Response(null, { status: 204 });
});
