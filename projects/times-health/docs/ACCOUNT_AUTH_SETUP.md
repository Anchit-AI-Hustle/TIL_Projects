# Times Health+ preview account setup

The canonical Cloudflare host routes /api/account to the dedicated times-health-account Worker backed by an isolated D1 database, times-health-accounts. Source: cloudflare/account-worker.mjs. Sign-up and sign-in use Indian mobile numbers and four-digit PINs without SMS, consistent with the portfolio preview requirement. Numbers are unverified identifiers, not proof of ownership. These accounts must never authorize health records, shared family data, or another product. Daily tracking remains on-device; do not enter sensitive medical data into the preview.

The database stores a keyed identifier, last four digits, random salt and keyed PIN digest, not the raw number or PIN. The PEPPER is a Worker secret; preserve it across deploys and never put it in Git. Sessions use random bearer cookies, only their hashes are stored, and sign-out revokes the session. Five attempts per account identifier per day, IP and registration caps, weak PIN rejection, same-origin checks and no caching are enforced by the Worker. No automatic SMS or PIN recovery is implemented. Do not share authentication databases with Parwah. PIN-only authentication is deliberately limited to this preview; production health services require verified identity, stronger authentication, recovery, ownership checks and privacy/security review.

## Deployment

Upload the account Worker as an ES module with the dedicated D1 binding DB and a stable secret binding PEPPER. Preserve the existing secret when updating the script. Route only times-health.anchit-tandon.com/api/account* to that Worker. The rest of the site remains separately deployed. The Next.js API is a fail-closed fallback requiring its own Supabase configuration and SMS; it is not the canonical preview backend. No user records should be inserted for live smoke tests without consent. Use an isolated test database for credential flow tests.

## Acceptance

Test successful creation, duplicate signup, wrong PIN, sign-in, cookie persistence, sign-out/revocation, request origin and rate limiting using isolated fixtures. Separately verify canonical HTTPS account GET and browser rendering. Do not report a live pass from repository or deployment status alone.

## Profile and fitness connection boundaries

The account worker now serves `/api/account/profile` and `/api/account/fitness` under the existing `/api/account*` route. The profile migration is `cloudflare/migrations/0002_profiles.sql`; it creates a per-account profile record with display name, language, activity level, selected wellness goals, preferred activities and units. It intentionally excludes date of birth, gender, diagnoses, medication lists, clinical records, biometric readings and third-party OAuth tokens.

The profile is scoped to the signed-in D1 account and requires the existing HttpOnly session cookie. The setup wizard supports save-progress and completion, and the profile remains editable. The connection catalogue reports provider capabilities and blockers; it does not represent any third-party service as connected.

The current PIN-only account is still an unverified preview identity. It is not strong enough to authorise third-party health-data access. Strava, Oura, WHOOP and Google Health OAuth are therefore blocked until verified account authentication, provider app credentials, least-privilege scopes, encrypted token storage, revocation and data-deletion flows are implemented and tested. Garmin additionally requires partner approval. Samsung Health requires a native SDK integration. Apple Health and Android Health Connect are the intended device-permission integrations, but their native SDK/plugin, entitlement and device-permission flows are not yet wired; do not present them as connected. Browser pages cannot request those native permissions.

Do not enable third-party OAuth by setting a display flag. The provider connection must be implemented end-to-end, with state/PKCE validation, token encryption at rest, refresh/revocation, consent records, scoped data retrieval, rate limiting and deletion handling. No OAuth secrets or tokens belong in Git.
