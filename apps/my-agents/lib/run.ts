import { randomUUID } from 'node:crypto';
import { runBatch, type NewsItem, type Writer } from '@til/agent-engine';
import type { Deliver } from './deliver.ts';
import type { SentMessage, Store, StoredAgent } from './store.ts';

export type RunReport = {
  agentId: string;
  name: string;
  messages: Pick<SentMessage, 'messageId' | 'channel' | 'text' | 'status' | 'storyIds'>[];
  held: { storyId: string; headline: string; stage: string; reason: string }[];
};

export async function runAgentOnStories(store: Store, agent: StoredAgent, stories: readonly NewsItem[], options: { baseUrl: string; deliver: Deliver; writer?: Writer; now: Date }): Promise<RunReport> {
  const { results, outgoing } = await runBatch(agent, stories, { baseUrl: options.baseUrl, writer: options.writer, sent: await store.sentChannels(agent.id) });
  const samples = new Set(stories.filter((s) => s.isSample).map((s) => s.id));
  const messages: RunReport['messages'] = [];
  for (const out of outgoing) {
    const message = { messageId: randomUUID(), agentId: agent.id, storyIds: out.storyIds, channel: out.channel, text: out.lines.join('\n'), deepLink: out.deepLink };
    if (!(await store.reserve(message, options.now))) continue;
    const status = await options.deliver(agent, message.messageId, out, out.storyIds.some((id) => samples.has(id)));
    await store.setStatus(message.messageId, status);
    messages.push({ messageId: message.messageId, channel: message.channel, text: message.text, storyIds: message.storyIds, status });
  }
  return {
    agentId: agent.id, name: agent.config.name, messages,
    held: results.flatMap(({ item, result }) => (result.outcome === 'suppress' ? [{ storyId: item.id, headline: item.headline, stage: result.stage, reason: result.reason }] : [])),
  };
}
