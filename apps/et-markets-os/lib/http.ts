import { randomUUID } from 'node:crypto';
import { z } from 'zod';

const COOKIE = 'et_os_visitor';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export class HttpError extends Error {
  readonly status: number;
  readonly issues?: unknown;
  constructor(status: number, message: string, issues?: unknown) { super(message); this.status = status; this.issues = issues; }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>, maxBytes = 100_000): Promise<T> {
  const raw = await request.text();
  if (raw.length > maxBytes) throw new HttpError(413, 'Request is too large');
  let json: unknown;
  try { json = JSON.parse(raw || '{}'); } catch { throw new HttpError(400, 'Request is not valid JSON'); }
  const body = schema.safeParse(json);
  if (!body.success) throw new HttpError(400, 'Request is missing or has invalid fields', body.error.issues.slice(0, 10).map((i) => ({ path: i.path.join('.'), message: i.message })));
  return body.data;
}

/** Turns thrown errors into JSON responses. Unexpected details go to the server log only. */
export const handle = <A extends unknown[]>(fn: (...args: A) => Promise<Response>) => async (...args: A): Promise<Response> => {
  try {
    return await fn(...args);
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message, issues: error.issues }, { status: error.status });
    console.error(error);
    return Response.json({ error: 'Something went wrong. Try again in a minute.' }, { status: 500 });
  }
};

/** Anonymous visitor: a random id in an HttpOnly cookie. Clearing cookies starts a fresh profile. */
export function visitor(request: Request): { id: string; headers: Record<string, string> } {
  const existing = request.headers.get('cookie')?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (existing && UUID.test(existing)) return { id: existing, headers: {} };
  const id = randomUUID();
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return { id, headers: { 'set-cookie': `${COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure}` } };
}

export const json = (data: unknown, init: { status?: number; headers?: Record<string, string> } = {}) =>
  Response.json(data, { status: init.status ?? 200, headers: { 'cache-control': 'no-store', ...init.headers } });

export const options = () => new Response(null, { status: 204 });
