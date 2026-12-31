import { handle, json, options } from '@/lib/http';
import { buildMood } from '@/lib/mood';
import { getUniverse } from '@/lib/quotes';

export const OPTIONS = options;

export const GET = handle(async () => {
  const { stocks, source } = await getUniverse();
  return json(buildMood(stocks, source));
});
