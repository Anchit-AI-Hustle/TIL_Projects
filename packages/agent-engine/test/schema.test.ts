// Runs db/schema.sql in a real Postgres (PGlite) with Supabase's auth stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';

test('schema applies, isolates owners and blocks repeat alerts', async () => {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    insert into auth.users values ('${A}'), ('${B}');
  `);
  await db.exec(readFileSync(new URL('../../../db/schema.sql', import.meta.url), 'utf8'));
  await db.exec('grant select, insert, update, delete on all tables in schema public to anon, authenticated');
  const as = (uid: string) => db.exec(`reset role; set test.uid = '${uid}'; set role authenticated;`);
  const insert = `insert into agents (name, assistant_target, scope_type, rule_tree_json, entity_filters, materiality_threshold, cadence, channels)
    values ('Mine', 'et', 'domain', '{}', '{}', '{}', '{}', $1) returning id`;

  await as(A);
  const { rows } = await db.query<{ id: string }>(insert, [['in_app']]);
  const agent = rows[0]!.id;
  await assert.rejects(db.query(insert, [['sms']]), /check constraint/);
  await assert.rejects(db.query(`insert into alert_logs (agent_id, news_item_id, channel, summary_text, deep_link_url, status) values ('${agent}', 'n', 'in_app', '', '', 'sent')`), /row-level security/);

  await db.exec('reset role');
  await db.exec(`insert into news_items (id, source, headline, published_at, url, materiality_score) values ('n', 'et', 'h', now(), 'https://example.com/n', 90)`);
  const log = `insert into alert_logs (agent_id, news_item_id, channel, summary_text, deep_link_url, status) values ('${agent}', 'n', 'in_app', 's', '/', 'simulated')`;
  await db.exec(log);
  await assert.rejects(db.exec(log), /unique constraint/);

  const count = async (table: string) => (await db.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0]!.n;
  await as(A);
  assert.deepEqual([await count('agents'), await count('alert_logs')], [1, 1]);
  await as(B);
  assert.deepEqual([await count('agents'), await count('alert_logs')], [0, 0]);
  await db.close();
});
