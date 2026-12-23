-- My Agents, for Supabase / PostgreSQL 15 or later.
-- Browsers read and write their own agents; only the server (service role) writes
-- news and alert logs, because it bypasses row level security.

create table agent_templates (
  id text primary key,
  name text not null,
  tags text[] not null,
  default_config_json jsonb not null
);

create table agents (
  id uuid primary key default gen_random_uuid(),
  -- A signed-in user, or the random id in an anonymous visitor's cookie.
  user_id uuid not null default auth.uid(),
  name text not null check (char_length(name) between 1 and 90),
  assistant_target text not null check (assistant_target in ('et', 'toi', 'health', 'marathon')),
  scope_type text not null check (scope_type in ('single', 'combined', 'domain')),
  scope_topics text[] not null default '{}',
  rule_tree_json jsonb not null,
  entity_filters jsonb not null,
  materiality_threshold jsonb not null,
  cadence jsonb not null,
  channels text[] not null check (cardinality(channels) > 0 and channels <@ array['imessage_rcs', 'in_app']),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  -- When a scheduled brief was last prepared.
  last_run_at timestamptz
);
create index agents_user on agents (user_id, created_at desc);
create index agents_active on agents (assistant_target) where is_active;

create table news_items (
  id text primary key,
  source text not null check (source in ('et', 'toi', 'health', 'marathon')),
  headline text not null,
  body text not null default '',
  topics text[] not null default '{}',
  entities text[] not null default '{}',
  published_at timestamptz not null,
  url text not null check (url like 'https://%'),
  materiality_score smallint not null check (materiality_score between 0 and 100),
  source_count smallint not null default 1 check (source_count > 0),
  move_percent numeric,
  is_breaking boolean not null default false,
  sentiment text not null default 'neutral' check (sentiment in ('positive', 'negative', 'neutral')),
  is_sample boolean not null default false
);
create index news_items_recent on news_items (source, published_at desc);

create table alert_logs (
  id uuid primary key default gen_random_uuid(),
  -- A brief covers several stories: one row each, sharing one message.
  message_id uuid not null default gen_random_uuid(),
  agent_id uuid not null references agents (id) on delete cascade,
  news_item_id text not null references news_items (id) on delete cascade,
  channel text not null check (channel in ('imessage_rcs', 'in_app')),
  summary_text text not null,
  deep_link_url text not null,
  status text not null check (status in ('simulated', 'queued', 'sent', 'failed')),
  sent_at timestamptz not null default now(),
  -- One story reaches a reader once per channel, even if a run is repeated.
  unique (agent_id, news_item_id, channel)
);
create index alert_logs_message on alert_logs (message_id);

alter table agent_templates enable row level security;
alter table agents enable row level security;
alter table news_items enable row level security;
alter table alert_logs enable row level security;

create policy "templates are public" on agent_templates for select using (true);
create policy "owners manage their agents" on agents for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "signed-in readers see news" on news_items for select to authenticated using (true);
create policy "owners read their alerts" on alert_logs for select to authenticated
  using (exists (select 1 from agents where agents.id = agent_id and agents.user_id = (select auth.uid())));
