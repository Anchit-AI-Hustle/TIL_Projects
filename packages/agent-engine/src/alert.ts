// The whole pipeline for one agent and one story.
import { evaluate } from './evaluate.ts';
import { summarise, type Writer } from './summary.ts';
import type { AgentConfig, Assistant, Channel, Decision, NewsItem } from './types.ts';

/** `tab` is the plan desk's own id for the assistant. */
export const ASSISTANT_INFO: Record<Assistant, { label: string; tab: string }> = {
  et: { label: 'Ask ET', tab: 'et-assistant' },
  toi: { label: 'Ask TOI', tab: 'toi-assistant' },
  health: { label: 'Ask Health+', tab: 'health-assistant' },
  marathon: { label: 'Ask Marathon', tab: 'marathon-assistant' },
};

export type Message = { channel: Channel; title?: string; text: string; button: { label: string; url: string } };
export type Alert = { lines: string[]; deepLink: string; messages: Message[] };
export type Result = Extract<Decision, { outcome: 'suppress' }> | { outcome: 'send'; alert: Alert };

export function buildDeepLink(baseUrl: string, assistant: Assistant, agentId: string, item: Pick<NewsItem, 'id' | 'headline'>): string {
  const url = new URL(baseUrl);
  url.searchParams.set('tab', ASSISTANT_INFO[assistant].tab);
  url.searchParams.set('agent_id', agentId);
  url.searchParams.set('story_id', item.id);
  url.searchParams.set('prompt', `What does this mean and what should I watch next? ${item.headline}`.slice(0, 300));
  return url.href;
}

export function formatMessage(channel: Channel, lines: string[], assistant: Assistant, url: string): Message {
  const button = { label: `Open in ${ASSISTANT_INFO[assistant].label} →`, url };
  if (channel === 'imessage_rcs') return { channel, text: lines.join('\n'), button };
  const [title, ...rest] = lines;
  return { channel, title, text: rest.join('\n'), button };
}

export async function runAgent(
  agent: { id: string; config: AgentConfig },
  item: NewsItem,
  options: { baseUrl: string; alreadySent?: readonly Channel[]; writer?: Writer },
): Promise<Result> {
  const { config } = agent;
  const decision = evaluate(config, item, options.alreadySent);
  if (decision.outcome === 'suppress') return decision;
  const lines = await summarise(item, options.writer);
  const deepLink = buildDeepLink(options.baseUrl, config.assistantTarget, agent.id, item);
  const channels = config.channels.filter((c) => !options.alreadySent?.includes(c));
  return { outcome: 'send', alert: { lines, deepLink, messages: channels.map((c) => formatMessage(c, lines, config.assistantTarget, deepLink)) } };
}
