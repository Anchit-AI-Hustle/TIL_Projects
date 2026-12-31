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
- **Daily briefs:** one message with up to three headlines, biggest first. The link opens the first story. A scheduler has to call the run endpoint; every 5 to 15 minutes is enough, and a late call still sends the brief once.
- **Visitors:** there is no sign-in. An agent belongs to a random id in a cookie, so clearing cookies loses it. Add rate limiting at the host before opening this to the public.
- **Phone numbers:** the app stores none. In live mode it posts a signed message to `MESSAGING_WEBHOOK_URL`, and the service behind it holds numbers and consent.
- **Feeds:** none is connected. A scheduler posts stories to the run endpoint.
- **Zero cannibalization** is a goal, not a result. It needs a holdout test comparing in-app sessions with and without alerts.

## Files

```text
apps/my-agents/
  app/page.tsx                     The My Agents screen                 done
  app/api/templates/route.ts       GET templates                        done
  app/api/health/route.ts          Which settings are present           done
  app/api/agents/route.ts          List and create                      done
  app/api/agents/[id]/route.ts     Edit, pause and delete               done
  app/api/agents/preview/route.ts  Evaluate stories, return the alerts  done
  app/api/agents/run/route.ts      Run agents, write alert logs         done
  app/api/alerts/route.ts          The visitor's delivery log           done
  components/                      Shell, builder, preview, agent list  done
  lib/env.ts                       Checked settings                     done
  lib/store*.ts                    Memory and Postgres storage          done
  lib/schedule.ts                  When a brief is due                  done
  lib/deliver.ts                   Simulated or signed webhook          done
  lib/writer.ts                    Model-written alerts, optional       done
packages/agent-engine/
  src/types.ts                     Shared contract                      done
  src/templates.ts                 Three starter templates              done
  src/fixtures.ts                  Sample stories, expected outcomes    done
  src/match.ts                     Whole-word text matching             done
  src/evaluate.ts                  Scope, rules, entities, materiality  done
  src/materiality.ts               Score for feeds that lack one        done
  src/summary.ts                   2-3 lines and the fact check         done
  src/alert.ts                     Pipeline, channels, deep links       done
  src/batch.ts                     Many stories, one daily brief        done
db/schema.sql                      Tables and access rules              done
```

The spec's tables gain a few columns: `scope_topics` (what a single or combined agent watches) on `agents`, and `topics`, `source_count`, `move_percent`, `is_breaking`, `sentiment` and `is_sample` on `news_items`, because the materiality gate reads them.

## ET Markets OS

ET Markets OS is an independent prototype under `et-markets-os/`, hosted at `/et-markets-os` with its executive pitch at `/et-markets-os/pitch` on `til-projects.anchit-tandon.com`. It does not add routes to the existing Next.js workspaces.

### Module-to-purpose map

| # | Module | User purpose | Business KPI |
| --- | --- | --- | --- |
| 1 | Adaptive onboarding and tier switcher | Configure Explorer, Beginner, Amateur, Intermediate, Advanced, Pro, Expert or Godmode, Investor/Trader/Both and assets | Activation and Day-1 retention |
| 2 | Personalized multi-asset feed | Read market news and data across equities, F&O, funds, ETFs, IPOs, bonds/NPS, commodities, forex, US stocks and crypto | DAU and habit loop |
| 3 | AI screener and inline ETStockIQ | Filter companies and inspect a concise research story | Core utility and subscription conversion |
| 4 | Custom price, screener and news agents | Save triggers and preview simulated Push/WhatsApp alerts | Retention and re-engagement |
| 5 | Learn-by-doing academy and paper sandbox | Learn, paper trade and save virtual SIP plans | Beginner trust and paid funnel |
| 6 | Portfolio X-Ray and broker sync preview | Inspect simulated holdings, allocation and risk flags | Switching cost and churn prevention |
| 7 | Live market intelligence | Review breadth, indices, institutional flows, sectors and macro context | Intraday engagement |
| 8 | Research mode and notification hygiene | Reduce simulated ads/autoplay and tune alert preferences | Churn prevention and trust recovery |
| 9 | Unified subscription and value recap | See Free versus ET Markets Pro value before engaging a locked feature | Conversion and ARPU |
| 10 | ET platform audit | Review utility, friction, actionability and proposed upgrades | Executive alignment |

### Runtime and data status

`frontend/` is a static responsive web app. `worker.js` serves `/api/et/*` and proxies quote requests to the supplied ET endpoints with browser-like headers and a 45-second in-memory cache. User state is isolated by a secure, HTTP-only browser session cookie and stored in Cloudflare KV. `backend/server.py` remains available for local development and persists to `backend/state.json` (override with `ET_MARKETS_STATE`); `scripts/serve-web.mjs` mounts the local UI and forwards API requests to port 8001. Screener rows, news feed and market-mood data are labeled sample/illustrative; they are not represented as live data. Broker connections and external notification delivery are simulations only.

The ET mark and wordmark are cropped from the saved ET masthead at `web/ET_Study/img/et-home.jpg`. The interface uses the ET red `#d51131` from the existing `web/assets/study-cinema.css` ET theme, with neutral black, white and gray surfaces.

The six-slide executive view is interactive, keyboard navigable and print-ready. Its ARR calculator exposes assumptions and directional targets; values are hypotheses requiring controlled experiments.

`scripts/build-cloudflare.mjs` bundles only `hub/` and the ET Markets OS frontend into `.cloudflare-dist/`. The Wrangler asset binding serves that bundle while the Worker handles clean routes and APIs. The `STATE` KV namespace is configured in `wrangler.jsonc`; deploy using `npm run deploy:cloudflare`.

For local development, run in separate terminals: `npm run et:api` and `npm run web`. The complete leadership memo is in `et-markets-os/EXECUTIVE_PITCH.md`.

## Steps

1. **Setup (done).** Contract, templates, sample stories, schema, settings, `GET /api/templates`.
2. **Engine (done).** Rule evaluator, entity matcher, materiality gate, 2 to 3 line summary, preview endpoint. Every pair in `EXPECTED` matches. The preview is public, so it uses the story's own words.
3. **Interface (done).** Dual-mode header, templates, rule builder, phone preview, saved agents, runs, delivery log. A visitor's run uses sample stories and is always simulated. A run with `CRON_SECRET` uses real stories, and can use model-written alerts.
4. **Deep links.** `?tab=<assistant>&agent_id=&story_id=&prompt=` opens the thread with context. The live plan desk needs a small change to read the last three.
5. **Verify.** Browser tests at 390, 820 and 1440, then deploy.
