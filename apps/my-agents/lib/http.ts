import { randomUUID } from 'node:crypto';
import { NewsItem, scoreMateriality } from '@til/agent-engine';
import { z } from 'zod';

const MAX_BYTES = 200_000;
const COOKIE = 'my_agents_visitor';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isId = (value: string) => UUID.test(value);

export class HttpError extends Error {
  readonly status: number;
  readonly issues?: unknown;
  constructor(status: number, message: string, issues?: unknown) { super(message); this.status = status; this.issues = issues; }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>, message: string, maxBytes = MAX_BYTES): Promise<T> {
  const raw = await request.text();
  if (raw.length > maxBytes) throw new HttpError(413, 'Request is too large');
  let json: unknown;
  try { json = JSON.parse(raw || '{}'); } catch { throw new HttpError(400, 'Request is not valid JSON'); }
  const body = schema.safeParse(json);
  if (!body.success) throw new HttpError(400, message, body.error.issues.slice(0, 10).map((i) => ({ path: i.path.join('.'), message: i.message })));
  return body.data;
}

/** Turns thrown errors into plain responses. Details of an unexpected one go to the log only. */
export const handle = <A extends unknown[]>(fn: (...args: A) => Promise<Response>) => async (...args: A): Promise<Response> => {
  try {
    return await fn(...args);
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message, issues: error.issues }, { status: error.status });
    console.error(error);
    return Response.json({ error: 'Something went wrong. Try again in a minute.' }, { status: 500 });
  }
};

/** An anonymous visitor is a random id in a cookie that page scripts cannot read. */
export function readVisitor(request: Request): string | null {
  const value = request.headers.get('cookie')?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  return value && isId(value) ? value : null;
}
export function ensureVisitor(request: Request): { id: string; headers: HeadersInit } {
  const existing = readVisitor(request);
  if (existing) return { id: existing, headers: {} };
  const id = randomUUID();
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return { id, headers: { 'set-cookie': `${COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure}` } };
}

/** A story may leave out its score; it is then worked out from its sources, price move and urgency. */
export const Story = z.preprocess((value) => {
  if (!value || typeof value !== 'object' || 'materialityScore' in value) return value;
  const signals = NewsItem.pick({ sourceCount: true, movePercent: true, isBreaking: true }).safeParse(value);
  return signals.success ? { ...value, materialityScore: scoreMateriality(signals.data) } : value;
}, NewsItem.extend({ headline: z.string().min(1).max(500), body: z.string().max(20_000) }));
