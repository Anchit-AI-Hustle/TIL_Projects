import type { AgentConfig, NewsItem } from '@til/agent-engine';
import { MAX_AGENTS, type SentMessage, type Store, type StoredAgent } from './store.ts';

type Row = Record<string, any>;
export type Query = (sql: string, params?: unknown[]) => Promise<Row[]>;

const iso = (value: unknown) => new Date(value as string | Date).toISOString();
const toAgent = (r: Row): StoredAgent => ({
  id: r.id, userId: r.user_id, isActive: r.is_active, createdAt: iso(r.created_at), lastRunAt: r.last_run_at && iso(r.last_run_at),
  config: {
    name: r.name, assistantTarget: r.assistant_target, scope: { type: r.scope_type, topics: r.scope_topics }, ruleTree: r.rule_tree_json,
    entityFilters: r.entity_filters, materiality: r.materiality_threshold, cadence: r.cadence, channels: r.channels,
  },
});
const toNews = (r: Row): NewsItem => ({
  id: r.id, source: r.source, headline: r.headline, body: r.body, topics: r.topics, entities: r.entities, publishedAt: iso(r.published_at), url: r.url,
  materialityScore: r.materiality_score, sourceCount: r.source_count, movePercent: r.move_percent === null ? null : Number(r.move_percent),
  isBreaking: r.is_breaking, sentiment: r.sentiment, isSample: r.is_sample,
});

const CONFIG_COLUMNS = ['name', 'assistant_target', 'scope_type', 'scope_topics', 'rule_tree_json', 'entity_filters', 'materiality_threshold', 'cadence', 'channels'];
const configValues = (c: AgentConfig) => [
  c.name, c.assistantTarget, c.scope.type, c.scope.topics, JSON.stringify(c.ruleTree), JSON.stringify(c.entityFilters),
  JSON.stringify(c.materiality), JSON.stringify(c.cadence), c.channels,
];
const NEWS_COLUMNS = ['source', 'headline', 'body', 'topics', 'entities', 'published_at', 'url', 'materiality_score', 'source_count', 'move_percent', 'is_breaking', 'sentiment', 'is_sample'];
const slots = (from: number, count: number) => Array.from({ length: count }, (_, i) => `$${from + i}`).join(', ');

/** Tables are in db/schema.sql. Every query for a visitor filters on user_id. */
export function postgresStore(query: Query): Store {
  return {
    async listAgents(userId) { return (await query('select * from agents where user_id = $1 order by created_at desc, id', [userId])).map(toAgent); },
    async createAgent(userId, config) {
      const [row] = await query(
        `insert into agents (user_id, ${CONFIG_COLUMNS.join(', ')}) select $1::uuid, $2::text, $3::text, $4::text, $5::text[], $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10::text[]
         where (select count(*) from agents where user_id = $1::uuid) < ${MAX_AGENTS} returning *`, [userId, ...configValues(config)]);
      return row ? toAgent(row) : null;
    },
    async updateAgent(userId, id, { config, isActive }) {
      const set = config ? `(${CONFIG_COLUMNS.join(', ')}) = (${slots(4, CONFIG_COLUMNS.length)}), ` : '';
      const [row] = await query(`update agents set ${set}is_active = coalesce($3::boolean, is_active) where user_id = $1 and id = $2 returning *`,
        [userId, id, isActive ?? null, ...(config ? configValues(config) : [])]);
      return row ? toAgent(row) : null;
    },
    async deleteAgent(userId, id) { return (await query('delete from agents where user_id = $1 and id = $2 returning id', [userId, id])).length > 0; },
    async activeAgents() { return (await query('select * from agents where is_active order by created_at')).map(toAgent); },
    async markRun(agentId, at) { await query('update agents set last_run_at = $2 where id = $1', [agentId, at.toISOString()]); },
    async saveNews(items) {
      for (const n of items) {
        await query(`insert into news_items (id, ${NEWS_COLUMNS.join(', ')}) values (${slots(1, NEWS_COLUMNS.length + 1)})
          on conflict (id) do update set (${NEWS_COLUMNS.join(', ')}) = (${NEWS_COLUMNS.map((c) => `excluded.${c}`).join(', ')})`,
        [n.id, n.source, n.headline, n.body, n.topics, n.entities, n.publishedAt, n.url, n.materialityScore, n.sourceCount, n.movePercent, n.isBreaking, n.sentiment, n.isSample]);
      }
    },
    async recentNews(since) { return (await query('select * from news_items where not is_sample and published_at >= $1 order by published_at desc limit 500', [since.toISOString()])).map(toNews); },
    async sentChannels(agentId) {
      const rows = await query(`select news_item_id, array_agg(channel) as channels from alert_logs where agent_id = $1 and status <> 'failed' group by news_item_id`, [agentId]);
      return new Map(rows.map((r) => [r.news_item_id, r.channels]));
    },
    async reserve(m, at) {
      const rows = await query(
        `insert into alert_logs (message_id, agent_id, news_item_id, channel, summary_text, deep_link_url, status, sent_at)
         select $1::uuid, $2::uuid, story, $4::text, $5::text, $6::text, 'queued', $7::timestamptz from unnest($3::text[]) as story
         on conflict (agent_id, news_item_id, channel) do update set message_id = excluded.message_id, summary_text = excluded.summary_text,
           deep_link_url = excluded.deep_link_url, status = 'queued', sent_at = excluded.sent_at where alert_logs.status = 'failed'
         returning id`, [m.messageId, m.agentId, m.storyIds, m.channel, m.text, m.deepLink, at.toISOString()]);
      if (rows.length === m.storyIds.length) return true;
      await query('delete from alert_logs where message_id = $1', [m.messageId]);
      return false;
    },
    async setStatus(messageId, status) { await query('update alert_logs set status = $2 where message_id = $1', [messageId, status]); },
    async listMessages(userId) {
      const rows = await query(
        `select l.message_id, l.agent_id, a.name, l.channel, l.summary_text, l.deep_link_url, l.status, l.sent_at, array_agg(l.news_item_id) as story_ids
         from alert_logs l join agents a on a.id = l.agent_id where a.user_id = $1
         group by l.message_id, l.agent_id, a.name, l.channel, l.summary_text, l.deep_link_url, l.status, l.sent_at
         order by l.sent_at desc limit 50`, [userId]);
      return rows.map((r): SentMessage => ({
        messageId: r.message_id, agentId: r.agent_id, agentName: r.name, channel: r.channel, text: r.summary_text,
        deepLink: r.deep_link_url, status: r.status, sentAt: iso(r.sent_at), storyIds: r.story_ids,
      }));
    },
  };
}
