# TIL Projects

Product concepts for The Economic Times, The Times of India and Times Health+, in one place. Independent work by Anchit Tandon, not affiliated with Times Internet.

| Folder | What it is |
| --- | --- |
| `apps/my-agents` | My Agents: custom news agents (Next.js) |
| `apps/et-markets-os` | ET Markets OS: 4-tier adaptive multi-asset investing, screener, alerts, sandbox & pitch deck (Next.js) |
| `packages/agent-engine` | Rules, templates and test stories shared by the app and the news backend |
| `db/schema.sql` | Postgres tables and row level security for My Agents |
| `web` | The Times pages from the portfolio: plan desk, news backend, ET and TOI studies and concepts |
| `hub` | The public listing page, [til-projects.anchit-tandon.com](https://til-projects.anchit-tandon.com) (`wrangler.jsonc` publishes it) |
| `projects/ai-telesuite` | AI TeleSuite, the telesales workspace |
| `projects/times-health` | Times Health+ all-in-one app, the current version |
| `projects/th-lifeengine` | TH-LifeEngine, the earlier Times Health+ app with plan generation |

## Run it

Needs Node 22.18 or later.

```bash
npm install
npm run dev          # My Agents on http://localhost:3000
npm run dev:markets  # ET Markets OS on http://localhost:3100/et-markets-os
npm run web          # hub and every Times page on http://localhost:8080
npm test
```

`projects/*` are complete apps with their own `package.json` and README. Install inside their folder.

## Copies, not the originals

`web/` and `projects/` are snapshots. The live sites still deploy from the original repositories, so make fixes there and re-import:

```bash
npm run import -- portfolio-times=/path/to/Anchit-Work-Portfolio
```

`projects.manifest.json` lists what is copied and what is left out. `projects.lock.json` records the source commit. An import stops if any file contains a credential. Importing replaces the whole destination folder.

Design and build plan: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
