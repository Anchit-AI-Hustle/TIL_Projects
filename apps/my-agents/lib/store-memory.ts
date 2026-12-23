import { randomUUID } from 'node:crypto';
import type { NewsItem } from '@til/agent-engine';
import { MAX_AGENTS, type SentMessage, type Store, type StoredAgent } from './store.ts';

const MAX_TOTAL = 2000;

/** Lasts until the server restarts. */
export function memoryStore(): Store {
  const agents = new Map<string, StoredAgent>();
  const news = new Map<string, NewsItem>();
  let messages: SentMessage[] = [];
  const own = (userId: string, id: string) => { const a = agents.get(id); return a?.userId === userId ? a : undefined; };
  const remove = (id: string) => { agents.delete(id); messages = messages.filter((m) => m.agentId !== id); };

  return {
    async listAgents(userId) { return [...agents.values()].filter((a) => a.userId === userId).reverse(); },
    async createAgent(userId, config) {
      if ([...agents.values()].filter((a) => a.userId === userId).length >= MAX_AGENTS) return null;
      if (agents.size >= MAX_TOTAL) remove(agents.keys().next().value!);
      const agent: StoredAgent = { id: randomUUID(), userId, config, isActive: true, createdAt: new Date().toISOString(), lastRunAt: null };
      agents.set(agent.id, agent);
      return agent;
    },
    async updateAgent(userId, id, patch) {
      const agent = own(userId, id);
      if (!agent) return null;
      const next = { ...agent, config: patch.config ?? agent.config, isActive: patch.isActive ?? agent.isActive };
      agents.set(id, next);
      return next;
    },
    async deleteAgent(userId, id) { if (!own(userId, id)) return false; remove(id); return true; },
    async activeAgents() { return [...agents.values()].filter((a) => a.isActive); },
    async markRun(agentId, at) { const a = agents.get(agentId); if (a) agents.set(agentId, { ...a, lastRunAt: at.toISOString() }); },
    async saveNews(items) { for (const item of items) news.set(item.id, item); },
    async recentNews(since) { return [...news.values()].filter((n) => !n.isSample && new Date(n.publishedAt) >= since); },
    async sentChannels(agentId) {
      const sent = new Map<string, SentMessage['channel'][]>();
      for (const m of messages) {
        if (m.agentId !== agentId || m.status === 'failed') continue;
        for (const id of m.storyIds) sent.set(id, [...(sent.get(id) ?? []), m.channel]);
      }
      return sent;
    },
    async reserve(message, at) {
      const agent = agents.get(message.agentId);
      const same = (m: SentMessage) => m.agentId === message.agentId && m.channel === message.channel && m.storyIds.some((id) => message.storyIds.includes(id));
      if (!agent || messages.some((m) => m.status !== 'failed' && same(m))) return false;
      messages = messages.filter((m) => !same(m));
      messages.push({ ...message, agentName: agent.config.name, status: 'queued', sentAt: at.toISOString() });
      return true;
    },
    async setStatus(messageId, status) { messages = messages.map((m) => (m.messageId === messageId ? { ...m, status } : m)); },
    async listMessages(userId) {
      return messages.filter((m) => own(userId, m.agentId)).map((m) => ({ ...m, agentName: agents.get(m.agentId)!.config.name })).reverse().slice(0, 50);
    },
  };
}
