import { readEnv } from '@/lib/env';

export const dynamic = 'force-dynamic';

/** Reports which settings are present, never their values. */
export function GET() {
  try {
    const env = readEnv();
    return Response.json({
      ok: true,
      databaseConfigured: Boolean(env.DATABASE_URL),
      summariserConfigured: Boolean(env.ANTHROPIC_API_KEY && env.ALERT_MODEL),
      delivery: env.DELIVERY_MODE,
    });
  } catch {
    return Response.json({ ok: false, error: 'Invalid environment settings. Check .env.example.' }, { status: 500 });
  }
}
