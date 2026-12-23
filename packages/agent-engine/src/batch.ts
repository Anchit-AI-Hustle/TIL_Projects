// One agent against many stories. A scheduled agent gets one brief instead of one alert per story.
import { buildDeepLink, formatMessage, runAgent, type Message, type Result } from './alert.ts';
import { evaluate } from './evaluate.ts';
import { clip, type Writer } from './summary.ts';
import type { AgentConfig, Channel, NewsItem } from './types.ts';

export const MAX_BRIEF_STORIES = 3;

export type Outgoing = { channel: Channel; storyIds: string[]; lines: string[]; deepLink: string; message: Message };
export type BatchResult = { results: { item: NewsItem; result: Result }[]; outgoing: Outgoing[] };

export async function runBatch(
  agent: { id: string; config: AgentConfig },
  items: readonly NewsItem[],
  options: { baseUrl: string; sent?: ReadonlyMap<string, readonly Channel[]>; writer?: Writer },
): Promise<BatchResult> {
  const { config } = agent;
  const sentFor = (item: NewsItem) => options.sent?.get(item.id) ?? [];
  const passing = items.filter((item) => evaluate(config, item, sentFor(item)).outcome === 'send').length;
  const isBrief = config.cadence.type === 'digest' && passing > 1;
  const results = await Promise.all(items.map(async (item) => ({
    item,
    // A brief lists headlines, so a written summary would be paid for and thrown away.
    result: await runAgent(agent, item, { baseUrl: options.baseUrl, alreadySent: sentFor(item), writer: isBrief ? undefined : options.writer }),
  })));

  if (!isBrief) {
    const outgoing = results.flatMap(({ item, result }) => (result.outcome !== 'send' ? [] : result.alert.messages.map((message) => (
      { channel: message.channel, storyIds: [item.id], lines: result.alert.lines, deepLink: result.alert.deepLink, message }))));
    return { results, outgoing };
  }

  const ranked = results.filter((r) => r.result.outcome === 'send').map((r) => r.item)
    .sort((a, b) => b.materialityScore - a.materialityScore || b.publishedAt.localeCompare(a.publishedAt));
  const outgoing = config.channels.flatMap((channel): Outgoing[] => {
    const stories = ranked.filter((item) => !sentFor(item).includes(channel)).slice(0, MAX_BRIEF_STORIES);
    if (!stories.length) return [];
    // A single leftover story still reads as a full 2 to 3 line alert.
    const only = stories.length === 1 ? results.find((r) => r.item === stories[0])!.result : null;
    const lines = only?.outcome === 'send' ? only.alert.lines : stories.map((s) => clip(s.headline.replace(/\s+/g, ' ').trim()));
    const deepLink = buildDeepLink(options.baseUrl, config.assistantTarget, agent.id, stories[0]!);
    return [{ channel, storyIds: stories.map((s) => s.id), lines, deepLink, message: formatMessage(channel, lines, config.assistantTarget, deepLink) }];
  });
  const used = new Set(outgoing.flatMap((o) => o.storyIds));
  return {
    outgoing,
    results: results.map((r) => (r.result.outcome === 'send' && !used.has(r.item.id)
      ? { item: r.item, result: { outcome: 'suppress', stage: 'brief', reason: `The brief already has ${MAX_BRIEF_STORIES} bigger stories` } }
      : r)),
  };
}
