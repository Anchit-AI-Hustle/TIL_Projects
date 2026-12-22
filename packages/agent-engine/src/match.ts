// Text matching shared by topics, rules and entity filters.
import type { NewsItem } from './types.ts';

const normalise = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

export const sameText = (a: string, b: string) => normalise(a) === normalise(b);

/** Whole words only, plurals included: "NIM" is not found in "minimum", "podcast" is found in "podcasts". */
export function mentions(text: string, phrase: string): boolean {
  const escaped = normalise(phrase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?:e?s)?(?![\\p{L}\\p{N}])`, 'u').test(normalise(text));
}

export const fullText = (item: Pick<NewsItem, 'headline' | 'body'>) => `${item.headline}\n${item.body}`;
