import { z } from 'zod';
import { handle, json, options, readBody, visitor } from '@/lib/http';
import { getUniverse } from '@/lib/quotes';
import { updateUser } from '@/lib/store';
import { BROKER_PRESETS, runXray } from '@/lib/xray';

export const OPTIONS = options;

const XrayBody = z.object({
  broker: z.enum(['zerodha', 'groww', 'cdsl', 'custom']).default('zerodha'),
  holdings: z.array(z.object({ symbol: z.string(), qty: z.number().positive(), avgPrice: z.number().positive() })).optional(),
  mfs: z.array(z.object({ scheme: z.string(), amount: z.number().positive() })).optional(),
});

export const POST = handle(async (request: Request) => {
  const { id, headers } = visitor(request);
  const body = await readBody(request, XrayBody);
  const { stocks, source } = await getUniverse();

  const preset = body.broker !== 'custom' ? BROKER_PRESETS[body.broker] : null;
  const holdings = body.holdings?.length ? body.holdings : preset?.holdings ?? BROKER_PRESETS.zerodha.holdings;
  const mfs = body.mfs?.length ? body.mfs : preset?.mfs ?? BROKER_PRESETS.zerodha.mfs;
  const brokerLabel = preset ? preset.label : 'Custom Portfolio';

  const report = runXray({ broker: brokerLabel, holdings, mfs }, stocks, source);

  await updateUser(id, (u) => {
    u.xray = { broker: brokerLabel, syncedAt: new Date().toISOString() };
    u.profile.stats.redFlagsCaught = Math.max(u.profile.stats.redFlagsCaught, report.redFlags.length);
  });

  return json({ ...report, presets: Object.values(BROKER_PRESETS).map((p) => ({ id: p.id, label: p.label, tagline: p.tagline })) }, { headers });
});
