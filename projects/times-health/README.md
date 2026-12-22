# All-in-One Health

Private consolidated source for the independent Times Health+ product concept. Canonical consumer URL: https://times-health.anchit-tandon.com/ (domain cutover is gated on acceptance).

## Development
Node 22, `npm ci`, `npm run dev`. Run `npm run build` and `npm run typecheck` before release. CI tests the standalone app locally; preview mobile wrapper builds are manual.

See [consolidation register](docs/CONSOLIDATION_REGISTER.md), [master requirements](docs/TIMES_HEALTH_MASTER_DIRECTIVE.md), and [source integrity](docs/TIMES_HEALTH_SOURCE_INTEGRITY.md). The legacy backend, production environment and private data are intentionally not migrated. No official app acquisition until release verification; no live transactions or unified authenticated accounts are claimed.
