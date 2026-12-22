import type { NewsItem } from './types.ts';

export type Signals = Pick<NewsItem, 'sourceCount' | 'movePercent' | 'isBreaking'>;

/**
 * A 0 to 100 starting score for feeds that do not supply one: 40 for being
 * published, up to 30 for independent sources, 15 for breaking, up to 15 for a
 * price move. The weights are a judgement, not measured against editors yet.
 */
export function scoreMateriality({ sourceCount, movePercent, isBreaking }: Signals): number {
  const sources = Math.min(30, (sourceCount - 1) * 10);
  const move = Math.min(15, Math.abs(movePercent ?? 0) * 3);
  return Math.round(40 + sources + (isBreaking ? 15 : 0) + move);
}
