// Where agents, stories and alerts are kept: memory by default, Postgres when DATABASE_URL is set.
import type { AgentConfig, Channel, NewsItem } from '@til/agent-engine';
import pg from 'pg';
import { readEnv } from './env.ts';
import { memoryStore } from './store-memory.ts';
import { postgresStore } from './store-postgres.ts';

export const MAX_AGENTS = 20;
export type Status = 'simulated' | 'queued' | 'sent' | 'failed';
export type StoredAgent = { id: string; userId: string; config: AgentConfig; isActive: boolean; createdAt: string; lastRunAt: string | null };
export type Reservation = { messageId: string; agentId: string; storyIds: string[]; channel: Channel; text: string; deepLink: string };
export type SentMessage = Reservation & { agentName: string; status: Status; sentAt: string };

export interface Store {
  listAgents(userId: string): Promise<StoredAgent[]>;
  /** Null when the visitor already has MAX_AGENTS. */
  createAgent(userId: string, config: AgentConfig): Promise<StoredAgent | null>;
  updateAgent(userId: string, id: string, patch: { config?: AgentConfig; isActive?: boolean }): Promise<StoredAgent | null>;
  deleteAgent(userId: string, id: string): Promise<boolean>;
  activeAgents(): Promise<StoredAgent[]>;
  markRun(agentId: string, at: Date): Promise<void>;
  saveNews(items: readonly NewsItem[]): Promise<void>;
  /** Real stories only. Sample stories never reach a scheduled run. */
  recentNews(since: Date): Promise<NewsItem[]>;
  /** Channels that carried each story. A failed send does not count, so it is tried again. */
  sentChannels(agentId: string): Promise<Map<string, Channel[]>>;
  /** Claims every story in the message before it is sent. False if another run got there first. */
  reserve(message: Reservation, at: Date): Promise<boolean>;
  setStatus(messageId: string, status: Status): Promise<void>;
  listMessages(userId: string): Promise<SentMessage[]>;
}

// Route handlers can be bundled apart from each other, so the one store lives on globalThis.
const shared = globalThis as { __myAgentsStore?: Store };

export function getStore(): Store {
  if (shared.__myAgentsStore) return shared.__myAgentsStore;
  const { DATABASE_URL } = readEnv();
  if (!DATABASE_URL) return (shared.__myAgentsStore = memoryStore());
  const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 5 });
  pool.on('error', (error) => console.error('Idle database connection failed:', error.message));
  return (shared.__myAgentsStore = postgresStore(async (sql, params) => (await pool.query(sql, params)).rows));
}
