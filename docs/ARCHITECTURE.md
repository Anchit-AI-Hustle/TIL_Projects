# My Agents architecture

## Two modes

- **Reactive:** the reader asks. Ask ET, Ask TOI, Ask Health+ and Ask Marathon answer in the app.
- **Proactive:** the agent watches. It sends 2 to 3 lines, and the link opens the full thread in the matching assistant.

```mermaid
flowchart LR
  subgraph Reader
    B[Agent Builder] -->|save| API
    B -->|live preview| P[POST /api/agents/preview]
    ASK[Ask ET / TOI / Health+ / Marathon]
  end
  API[/api/agents/] --> DB[(agents)]
  F[ET and TOI feeds] --> N[(news_items)]
  T[Scheduler or Run button] --> RUN[POST /api/agents/run]
  subgraph Engine [packages/agent-engine]
    S[Scope] --> R[AND / OR / NOT] --> E[Entities] --> M[Materiality] --> D[Not sent before] --> W[2-3 line summary] --> C[Channel format] --> L[Deep link]
  end
  N --> S
  DB --> S
  RUN --> S
  P --> S
  L --> LOG[(alert_logs)] --> OUT[iMessage / RCS / In-app]
  OUT -->|agent_id, story_id, prompt| ASK
```

Preview and run call the same engine. A preview therefore cannot promise an alert that a run would suppress.

## Decisions

| Decision | Why |
| --- | --- |
| The engine is a plain TypeScript package with no framework or network code | Next.js uses it now, and the Cloudflare Worker behind the live plan desk can import it later |
| Rules are a tree, checked by one schema | The live prototype has three flat text boxes and cannot express "(A or B) and not C" |
| Suppressed items name the stage that stopped them | Readers can see why an agent stayed quiet, and tests can assert it |
| Storage is behind an interface, in memory until `DATABASE_URL` is set | The prototype runs with no accounts |
| Delivery is simulated unless `DELIVERY_MODE=live` | A test run can never message a real person |
| A story is sent once per agent and channel, enforced by the database | Repeated or overlapping runs cannot send twice |

## Limits to plan around

- **iMessage:** Apple has no open API for sending alerts. A business needs Apple Messages for Business, normally through an approved provider, with Apple's approval and the reader's opt-in. Treat RCS as the first real channel. Confirm current terms with a provider before promising iMessage.
- **RCS:** needs a verified sender and carrier approval. Twilio documents support on Android and on iOS 18 or later, with SMS fallback. Coverage on Indian carriers is not verified here.
- **Materiality score:** the feeds do not supply one. Sample stories carry a fixed score. `scoreMateriality` gives other stories one from their sources, price move and urgency. Its weights are a starting judgement and need checking against editors' choices.
- **Fact check:** it rejects figures and names that are not in the story, and falls back to the story's own words. It cannot catch a wrong verb, such as "raised" for "cut".
- **Morning briefs:** each story is prepared as its own alert. Grouping them into one brief comes with the scheduler in Step 3.
- **Zero cannibalization** is a goal, not a result. It needs a holdout test comparing in-app sessions with and without alerts.

## Files

```text
apps/my-agents/
  app/page.tsx                     Step 1 screen; full My Agents view in Step 3
  app/api/templates/route.ts       GET templates                        done
  app/api/health/route.ts          Which settings are present           done
  app/api/agents/route.ts          List and create                      Step 3
  app/api/agents/[id]/route.ts     Update and delete                    Step 3
  app/api/agents/preview/route.ts  Evaluate stories, return the alerts  done
  app/api/agents/run/route.ts      Run agents, write alert logs         Step 3
  lib/env.ts                       Checked settings                     done
packages/agent-engine/
  src/types.ts                     Shared contract                      done
  src/templates.ts                 Three starter templates              done
  src/fixtures.ts                  Sample stories, expected outcomes    done
  src/match.ts                     Whole-word text matching             done
  src/evaluate.ts                  Scope, rules, entities, materiality  done
  src/materiality.ts               Score for feeds that lack one        done
  src/summary.ts                   2-3 lines and the fact check         done
  src/alert.ts                     Pipeline, channels, deep links       done
db/schema.sql                      Tables and access rules              done
```

The spec's tables gain a few columns: `scope_topics` (what a single or combined agent watches) on `agents`, and `topics`, `source_count`, `move_percent`, `is_breaking`, `sentiment` and `is_sample` on `news_items`, because the materiality gate reads them.

## Steps

1. **Setup (done).** Contract, templates, sample stories, schema, settings, `GET /api/templates`.
2. **Engine (done).** Rule evaluator, entity matcher, materiality gate, 2 to 3 line summary, preview endpoint. Every pair in `EXPECTED` matches. The preview is public, so it uses the story's own words; the model-written version is added with the protected run endpoint in Step 3.
3. **Interface.** Dual-mode header, templates, rule builder, phone preview, agent list, delivery log.
4. **Deep links.** `?tab=<assistant>&agent_id=&story_id=&prompt=` opens the thread with context. The live plan desk needs a small change to read the last three.
5. **Verify.** Browser tests at 390, 820 and 1440, then deploy.
