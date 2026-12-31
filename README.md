# TIL Projects

Product concepts for The Economic Times, The Times of India and Times Health+, in one place. Independent work by Anchit Tandon, not affiliated with Times Internet.

| Folder | What it is |
| --- | --- |
| `apps/my-agents` | My Agents: custom news agents (Next.js) |
| `et-markets-os` | Adaptive ET Markets research prototype with a Python API and executive pitch |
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
npm run dev      # My Agents on http://localhost:3000
npm run web      # hub and every Times page on http://localhost:8080
npm test
```

### ET Markets OS

Run the API and root web server in separate terminals. The app is available at `http://localhost:8080/et-markets-os`; the six-slide leadership pitch is at `/et-markets-os/pitch`.

```bash
npm run et:api   # Python 3 API on http://localhost:8001
npm run web      # Static app + API bridge on http://localhost:8080
```

The prototype persists profile, alerts, learning and sandbox activity in `et-markets-os/backend/state.json`. ET quote endpoints are attempted on demand; curated feed, screener and market-mood rows are clearly identified as prototype data. See [the leadership brief](et-markets-os/EXECUTIVE_PITCH.md) and [architecture notes](docs/ARCHITECTURE.md#et-markets-os).

`projects/*` are complete apps with their own `package.json` and README. Install inside their folder.

## Copies, not the originals

`web/` and `projects/` are snapshots. The live sites still deploy from the original repositories, so make fixes there and re-import:

```bash
npm run import -- portfolio-times=/path/to/Anchit-Work-Portfolio
```

`projects.manifest.json` lists what is copied and what is left out. `projects.lock.json` records the source commit. An import stops if any file contains a credential. Importing replaces the whole destination folder.

Design and build plan: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
