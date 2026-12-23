import { z } from 'zod';

const optional = z.string().trim().optional().transform((v) => v || undefined);
const httpsUrl = optional.pipe(z.url({ protocol: /^https$/ }).optional());

const Env = z
  .object({
    DATABASE_URL: optional,
    ANTHROPIC_API_KEY: optional,
    ALERT_MODEL: optional,
    DELIVERY_MODE: optional.pipe(z.enum(['simulated', 'live']).default('simulated')),
    MESSAGING_WEBHOOK_URL: httpsUrl,
    MESSAGING_WEBHOOK_SECRET: optional,
    CRON_SECRET: optional,
    ASSISTANT_BASE_URL: optional.pipe(z.url().default('https://anchit-tandon.com/et-telecalling')),
  })
  .refine((e) => e.DELIVERY_MODE !== 'live' || (e.MESSAGING_WEBHOOK_URL && e.MESSAGING_WEBHOOK_SECRET), {
    message: 'DELIVERY_MODE=live needs MESSAGING_WEBHOOK_URL and MESSAGING_WEBHOOK_SECRET',
  });

export const readEnv = (source: Record<string, string | undefined> = process.env) => Env.parse(source);
