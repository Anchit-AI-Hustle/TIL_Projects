import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { handle, HttpError, json, options, readBody, visitor } from '@/lib/http';
import { getUser, updateUser } from '@/lib/store';
import type { AlertRule } from '@/lib/types';

export const OPTIONS = options;

const CreateAlert = z.object({
  kind: z.enum(['price', 'screener', 'agent']),
  name: z.string().min(2).max(120),
  symbol: z.string().max(24).optional(),
  direction: z.enum(['above', 'below']).optional(),
  price: z.number().positive().optional(),
  query: z.string().max(300).optional(),
  expression: z.string().max(400).optional(),
  channels: z.array(z.enum(['inapp', 'push', 'whatsapp'])).min(1).default(['inapp', 'whatsapp']),
});

export const GET = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const user = await getUser(id);
  return json({ alerts: user.alerts, fires: user.fires.slice(0, 25) }, { headers });
});

export const POST = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const body = await readBody(request, CreateAlert);
  if (body.kind === 'price' && (!body.symbol || !body.price)) {
    throw new HttpError(400, 'Price alerts require a symbol and target price.');
  }
  if (body.kind === 'screener' && !body.query?.trim()) {
    throw new HttpError(400, 'Screener alerts require a query.');
  }
  if (body.kind === 'agent' && !body.expression?.trim()) {
    throw new HttpError(400, 'Proactive agents require an instruction.');
  }
  const rule: AlertRule = {
    id: randomUUID(),
    kind: body.kind,
    name: body.name.trim(),
    symbol: body.symbol?.trim().toUpperCase(),
    direction: body.direction ?? 'above',
    price: body.price,
    query: body.query?.trim(),
    expression: body.expression?.trim(),
    channels: body.channels,
    createdAt: new Date().toISOString(),
    lastFired: null,
    fireCount: 0,
  };
  const alerts = await updateUser(id, (u) => {
    u.alerts.unshift(rule);
    return u.alerts;
  });
  return json({ alert: rule, alerts }, { status: 201, headers });
});

export const DELETE = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const alertId = new URL(request.url).searchParams.get('id');
  if (!alertId) throw new HttpError(400, 'Missing alert id');
  const alerts = await updateUser(id, (u) => {
    u.alerts = u.alerts.filter((a) => a.id !== alertId);
    return u.alerts;
  });
  return json({ alerts }, { headers });
});
