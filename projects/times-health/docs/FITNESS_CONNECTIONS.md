# Fitness and wearable integrations

Last reviewed: 18 December 2026.

## Current integration strategy

Use device health stores as the first-party aggregation layer wherever possible. On iOS, read Apple Health through HealthKit in the native app. On Android, read Android Health Connect through the native app. This avoids building separate sync pipelines for every watch vendor: users can grant the health app access to data already shared with the platform health store. Browser/PWA sessions cannot request native HealthKit or Health Connect permissions.

Third-party sign-in integrations use OAuth 2.0 authorization-code flow only. The app must request minimum scopes, validate state (and PKCE where supported), exchange codes server-side, encrypt refresh/access tokens at rest, refresh tokens safely, support disconnect/revocation and data deletion, and never collect a user's provider password.

## Provider feasibility

| Provider | Integration path | Current state / dependency |
|---|---|---|
| Apple Health | HealthKit native iOS permission | Feasible in principle on iOS native builds; native plugin, HealthKit entitlement and permission flow are not yet implemented. Not available in browser. |
| Android Health Connect | Health Connect native Android permission | Feasible in principle on Android native builds; Health Connect SDK permissions and device tests are not yet implemented. Not available in browser. |
| Strava | OAuth 2.0 + Strava API v3 | Technically feasible after registering a Strava developer app and configuring client credentials, callback URL and approved scopes. |
| Oura | Oura API v2 + OAuth 2.0 | Technically feasible after registering an OAuth app and configuring credentials/scopes. Personal access tokens were deprecated in December 2025. |
| WHOOP | OAuth 2.0 + WHOOP API | Technically feasible after creating a developer app and obtaining client credentials; production launch has provider requirements. |
| Google Health (Fitbit / Pixel ecosystem) | Google OAuth 2.0 + Google Health API | Successor to the legacy Fitbit Web API. All scopes are restricted and require a privacy/security review. |
| Garmin Connect | Garmin Health API | Requires Garmin partner approval and approved credentials; not a self-serve generic OAuth integration. |
| Samsung Health | Android Health Connect (preferred); Samsung Health Data SDK as a separate native option | Samsung Health data can be shared through Health Connect once the app's native integration is shipped. Direct Samsung Health Data SDK distribution requires partner registration/approval. |
| Fitbit Web API | Legacy Fitbit OAuth/API | Retired; do not build a new Fitbit Web API integration. Migrate to Google Health API when approved. |
| Google Fit | Legacy Google Fit APIs | Deprecating in 2026; use Health Connect for Android on-device data or Google Health API for approved cloud-based integrations. |

## Current product behavior

The profile page presents the connection catalogue and explains each provider's status. Apple Health and Health Connect are currently marked as native integration required; no native connector is falsely presented as active. The current preview account uses an unverified mobile identifier plus a four-digit PIN. It must not authorise third-party health-data connections. OAuth connection buttons remain unavailable until the account service is upgraded to verified authentication and encrypted token storage is deployed. The connection catalogue is a capability/status view, not proof of a successful connection.

## Required secrets and callback configuration

Do not create credentials or secrets in source control. For every provider enabled later, register a production app and configure its client ID, client secret and exact HTTPS callback URI as Worker secrets. Store the token encryption key as a Worker secret. Keep test and production apps separate. Only enable providers after their complete connect → consent → callback → token exchange → data read → refresh → disconnect → revoke → delete journey passes in an isolated test account.

## Official references

- Strava OAuth: https://developers.strava.com/docs/authentication/
- Strava API: https://developers.strava.com/docs/
- Oura API v2: https://api.ouraring.com/v2/docs
- Oura OAuth: https://cloud.ouraring.com/docs/authentication
- WHOOP OAuth: https://developer.whoop.com/docs/developing/oauth/
- WHOOP API: https://developer.whoop.com/api/
- Google Health API: https://developers.google.com/health/about
- Android Health Connect: https://developer.android.com/health-and-fitness/health-connect\n- Samsung Health via Health Connect: https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect\n- Samsung Health Data SDK partner process: https://developer.samsung.com/health/data/process.html
- Google Fit migration: https://developer.android.com/health-and-fitness/health-connect/migration/fit/faq
