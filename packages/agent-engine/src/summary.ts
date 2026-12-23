// Writes the 2 to 3 line alert, and checks any alert written by a model.
import { fullText, mentions } from './match.ts';
import type { NewsItem } from './types.ts';

export const MAX_LINE = 140;
const SAMPLE = '[Sample] ';

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();
export function clip(text: string): string {
  if (text.length <= MAX_LINE) return text;
  return `${text.slice(0, MAX_LINE - 1).replace(/\s+\S*$/, '')}…`;
}

function firstSentence(body: string): string {
  const text = oneLine(body);
  const end = text.search(/(?<!\b(?:Mr|Mrs|Ms|Dr|Rs|No|St|vs|Ltd|Inc|Co))[.!?](?=\s+["'“‘[(]?[\p{Lu}\p{N}])/u);
  return end === -1 ? text : text.slice(0, end + 1);
}

function factLine(item: NewsItem): string {
  const { movePercent: move } = item;
  return [
    item.isBreaking && 'Breaking',
    move !== null && move !== 0 && `Price ${move > 0 ? 'up' : 'down'} ${Math.abs(move)}%`,
    `${item.sourceCount} ${item.sourceCount === 1 ? 'source' : 'sources'}`,
  ].filter(Boolean).join(' · ');
}

/** Uses only the story's own words, so it cannot invent anything. */
export function extractSummary(item: NewsItem): string[] {
  return [clip(oneLine(item.headline)), clip(firstSentence(item.body)), factLine(item)].filter(Boolean);
}

const NUMBER = /\d+(?:[.,]\d+)*/g;
const NUMBER_WORD = /\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|hundred|thousand|lakh|crore|million|billion|trillion|half|double|triple)\b/gi;
const numbers = (text: string) => (text.match(NUMBER) ?? []).map((n) => String(Number(n.replaceAll(',', ''))));
const COMMON_OPENERS = new Set('a an the this that these it its in on at for from after before with as and but no new shares price prices breaking source sources'.split(' '));

/**
 * Reasons a written alert cannot be trusted. Catches invented figures and names
 * and the wrong length. It cannot tell that "raised" should have been "cut".
 */
export function summaryProblems(lines: string[], item: NewsItem): string[] {
  const problems: string[] = [];
  if (lines.length < 2 || lines.length > 3) problems.push(`Has ${lines.length} lines, needs 2 or 3`);
  if (lines.some((l) => !l.trim() || l.length > MAX_LINE || /[\r\n]/.test(l))) problems.push(`A line is empty, broken or over ${MAX_LINE} characters`);
  if (item.isSample && !lines[0]?.startsWith(SAMPLE)) problems.push('A sample story is not labelled');

  const text = lines.join('\n').replaceAll(SAMPLE, '');
  const source = `${fullText(item)}\n${factLine(item)}`;
  const known = new Set(numbers(source));
  for (const n of numbers(text)) if (!known.has(n)) problems.push(`The figure ${n} is not in the story`);
  for (const word of text.match(NUMBER_WORD) ?? []) if (!mentions(source, word)) problems.push(`"${word}" is not in the story`);
  for (const word of text.match(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}&-]*/gu) ?? []) {
    if (!COMMON_OPENERS.has(word.toLowerCase()) && !mentions(`${source}\n${item.entities.join('\n')}`, word)) problems.push(`"${word}" is not in the story`);
  }
  return problems;
}

export type Writer = (item: NewsItem) => Promise<string[]>;

/** Uses the writer's version only if it passes every check. Otherwise the story's own words are sent. */
export async function summarise(item: NewsItem, writer?: Writer): Promise<string[]> {
  if (writer) {
    try {
      const lines = await writer(item);
      if (!summaryProblems(lines, item).length) return lines;
    } catch {
      // A writer that is down must not stop the alert.
    }
  }
  return extractSummary(item);
}
