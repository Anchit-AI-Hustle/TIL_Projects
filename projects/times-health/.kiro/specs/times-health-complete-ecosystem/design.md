# Design Document — Times Health+ Complete Ecosystem

## Overview

The Times Health+ ecosystem is a Next.js 16 (App Router) web application, deployed to Cloudflare Pages/Workers, with a Capacitor-wrapped native layer for iOS and Android preview builds. The backend relies on Supabase Auth and Database, Cloudflare Workers and D1 for edge routing, and local device storage for health metric snapshots. This design covers every requirement from the master directive; requirements that need authorised external services are designed with explicit handoff boundaries and dependency records.

Key decisions:
- Zero new paid services. All new persistence goes into the existing Supabase project.
- All client-side health data remains on-device (localStorage / sessionStorage) until a user explicitly syncs to the authenticated Supabase backend.
- The acquisition system stays governed by `acquisitionPolicy.ts` with an empty manifest.
- Parwah and LoosenUp are Remote External Providers; no sensitive data crosses the boundary without an authorised API.
- The single My Wellbeing hub (DailyTracker) is the only action tracker; no duplicate implementations.

---

## Architecture

```mermaid
graph TD
    Browser["Browser / PWA"] --> NextApp["Next.js 16 App Router\n/app/times-health/[[...section]]"]
    NextApp --> AccountAPI["/api/account\nSupabase Auth"]
    NextApp --> DataAPI["/api/data\nSupabase DB (new)"]
    NextApp --> CFWorker["Cloudflare Worker\naccount-worker.mjs"]
    CFWorker --> SupabaseAuth["Supabase Auth"]
    Browser --> LocalStore["localStorage\nsessionStorage\n(health snapshots, plans)"]
    NativeApp["Capacitor Native\nAndroid / iOS"] --> Browser
    NativeApp --> HealthKit["Apple HealthKit\n(iOS native only)"]
    NativeApp --> HealthConnect["Android Health Connect\n(Android native only)"]
    NativeApp --> LocalNotif["@capacitor/local-notifications"]
    Browser --> GPS["navigator.geolocation\n(foreground)"]
    Browser --> Parwah["Parwah\nhttps://parwah-hq.anchit-tandon.com/"]
    Browser --> LoosenUp["LoosenUp\nhttps://loosenup.anchit-tandon.com/"]
    Browser --> RaceOrg["Race organiser\nhttps://timeshealthplus.com/times-events/marathon"]
    Browser --> YogaProvider["Yoga provider\nhttps://timeshealthplus.com/TH/plans"]
```

---

## Components and Interfaces

### Component Inventory and File Map

| Component | File(s) | Requirement(s) |
|---|---|---|
| Shell & navigation | `HealthNavigation.tsx`, `health.module.css` | 1 |
| Home experience | `HomeExperience.tsx` | 6 |
| My Wellbeing hub | `DailyTracker.tsx` | 6, 11 |
| Health dashboard | `ActivityDashboard.tsx`, `HealthTrackerExperience.tsx` | 7, 8 |
| GPS tracker | `GpsActivity.tsx` | 16 |
| Account | `AccountExperience.tsx`, `app/api/account/route.ts` | 4 |
| Onboarding | `OnboardingFlow.tsx` *(new)* | 5 |
| Run history | `RunHistory.tsx` *(new)* | 16 |
| Training plans | `TrainingPlan.tsx` *(new)* | 17 |
| Hydration system | integrated in `ActivityDashboard`, `WellbeingCompanion.tsx` | 14 |
| Yoga catalogue | `FirstPartyHero.tsx`, `ActivityTools.tsx`, `sourceCatalog.ts` | 12, 13 |
| Race ecosystem | `RaceExperience.tsx`, `sourceCatalog.ts` | 15 |
| Challenges | `ChallengesExperience.tsx` *(new)* | 18 |
| Achievements | `AchievementsExperience.tsx` *(new)* | 18 |
| Profile | `ProfileExperience.tsx` *(new)* | 24 |
| Settings | `SettingsExperience.tsx` *(new)* | 24 |
| Notifications | `NotificationCentre.tsx` *(new)* | 24 |
| Assistant | `WellbeingCompanion.tsx` (extend) | 11 |
| Nutrition | `NutritionExperience.tsx` *(new)* | 21 |
| Play/sports | `PlayExperience.tsx` *(new)* | 22 |
| Parwah handoff | `page.tsx` product entry | 19 |
| LoosenUp handoff | `page.tsx` product entry + in-app calm | 20 |
| Data API | `app/api/data/route.ts` *(new)* | 26 |
| Source catalog | `sourceCatalog.ts` | 2, 15 |
| Acquisition policy | `acquisitionPolicy.ts` | 25 |
| Traceability register | `docs/REQUIREMENTS_TRACEABILITY.md` *(new)* | 30 |
| Native wrapper | `mobile/` | 25 |
| CI scripts | `scripts/*.mjs` | 28, 29 |

---

## Data Models

### User Account (Supabase)
```typescript
// Stored in Supabase auth.users (phone + PIN-derived password)
// Extended profile in public.th_profiles:
interface ThProfile {
  id: string;               // = auth.users.id
  phone_last4: string;
  display_name?: string;
  birth_year?: number;
  gender?: string;
  language: 'en' | 'hi';
  activity_level: 'low'|'moderate'|'active'|'very_active';
  goals: string[];
  preferred_activities: string[];
  onboarding_complete: boolean;
  onboarding_step: number;
  consent_health_data: boolean;
  consent_health_data_at?: string;
  consent_family_access: boolean;
  consent_family_access_at?: string;
  unit_system: 'metric'|'imperial';
  created_at: string;
  updated_at: string;
}
```

### Health Entry (local + optionally Supabase)
```typescript
interface HealthEntry {
  date: string;             // YYYY-MM-DD in Asia/Kolkata
  metric: HealthMetricId;
  value: number;
  unit: string;
  source: 'manual'|'apple_health'|'health_connect'|'xml_import'|'gps';
  recorded_at: string;      // ISO timestamp
  sync_at?: string;
}
```

### GPS Activity
```typescript
interface GpsActivity {
  id: string;
  date: string;
  mode: 'run'|'walk';
  distance_meters: number;
  duration_seconds: number;
  splits: number[];         // pace seconds/km per km
  route_consented: boolean;
  // route stored separately and only if consented
}
```

### Training Plan
```typescript
interface TrainingPlan {
  id: string;
  user_id: string;
  target: '3k'|'5k'|'10k'|'half'|'walk';
  target_date: string;
  weekly_days: number;
  weeks: TrainingWeek[];
  created_at: string;
}
interface TrainingWeek {
  week: number;
  workouts: TrainingWorkout[];
}
interface TrainingWorkout {
  day: number;             // ISO weekday 1-7
  type: 'easy'|'tempo'|'long'|'recovery'|'yoga'|'strength'|'rest';
  description: string;
  target_minutes?: number;
  target_km?: number;
  completed?: string;      // ISO timestamp when linked GPS activity
}
```

### Challenge
```typescript
interface Challenge {
  id: string;
  type: 'steps'|'distance'|'yoga'|'hydration'|'combined';
  period: 'daily'|'weekly';
  target: number;
  unit: string;
  start_date: string;
  end_date: string;
}
interface ChallengeProgress {
  challenge_id: string;
  user_id: string;
  value: number;           // derived from real health entries
  completed: boolean;
  joined_at: string;
}
```

### Notification
```typescript
interface NotificationRecord {
  id: string;
  user_id: string;
  type: 'hydration'|'yoga'|'race'|'family'|'health_reminder'|'subscription'|'challenge';
  title: string;
  body: string;
  deep_link: string;
  read: boolean;
  snoozed_until?: string;
  created_at: string;
}
```

---

## Modules

### 1. Shell and responsive layout (Req 1)

Extend `health.module.css` with safe-area insets, `env(safe-area-inset-*)`. Audit every component for 44px touch targets, WCAG AA contrast, and no horizontal overflow at 320px. Add CSS media queries for `(prefers-reduced-motion: reduce)` to all animation utilities. CI: extend `times-health-ui-smoke.mjs` to assert all viewport breakpoints and no horizontal scrollbar.

### 2. Brand and imagery (Req 2)

Add an image-load-check CI step that validates all `sourceCatalog.ts` URLs return 200. Extend `MediaImage.tsx` with an `onError` fallback to `ServiceArtwork`. Add an automated assertion that every `<img>` and CSS background on consumer routes resolves within the timeout. CI: `first-party-audit.yml`.

### 3. Cinematic design (Req 3)

Audit `WellnessMotion`, `CinematicMedia`, `MotionExperience`. Use `IntersectionObserver` to cancel rAF loops for off-screen elements. Gate animation start behind `window.matchMedia('(prefers-reduced-motion: no-preference)')`. Never start cinematic effects while GPS is recording (`data-gps-active`).

### 4. Authentication and security (Req 4)

`app/api/account/route.ts` already implements the core flow. Gaps to close:
- Add a Supabase-backed rate-limit table (`th_otp_attempts`) with a check before every OTP send/verify.
- Add account recovery: a `POST /api/account` with `action:"recover"` triggers OTP re-verification then PIN reset.
- Implement session refresh: `GET /api/account` checks cookie expiry and sets a new short-lived cookie using the refresh token.
- Implement account deletion: `DELETE /api/account` revokes session and queues data deletion.
- Add Google and email OAuth paths behind feature flags driven by env vars; hide buttons when env vars absent.
- Keep phone ownership verification via Supabase OTP as the strong path; label PIN-only flow as preview explicitly in UI.

### 5. Onboarding (Req 5)

New `OnboardingFlow.tsx` as a multi-step wizard rendered in the account section after first sign-in. Steps persisted to `th_profiles`. Language, goals and preferences saved on each step so partial completion is preserved. `existing-user bypass` controlled by `onboarding_complete` flag in profile. Consent steps store `consent_health_data_at` and `consent_family_access_at` timestamps.

### 6. Personalised home (Req 6)

Extend `HomeExperience.tsx` to accept a `userState` server-side prop (membership, training plan, next race) fetched from Supabase via the Data API. Use `Suspense` with a skeleton to avoid layout shift. Home states: new user → onboarding CTA; expiring membership → renewal nudge; registered runner → race countdown prominent; offline → offline banner. All determined from real flags, never hardcoded.

### 7–8. Health dashboard and sync (Req 7, 8)

`ActivityDashboard.tsx` already handles manual + native reads for steps, distance, calories, water, sleep, activity time. Extend to cover:
- Remaining metrics (heart rate, weight, blood pressure, etc.) as manual-entry-only (native only on eligible builds).
- Stale-data detection: if `nativeDay !== today` and `lastSync > 2 hours`, mark readings stale.
- Missing-data display: render `—` and a neutral placeholder, never `0`.
- Metric-level unit selection (km/mi, kg/lbs) persisted to `th-activity-units-v1` in localStorage.
- After authentication, optionally sync the local activity history to `th_health_entries` in Supabase (opt-in, explicit button).

### 9. Health data connections (Req 9)

The Capacitor health plugin (`@capgo/capacitor-health`) is already declared. Add:
- Apple Health XML import: a file input accepting `.xml`, parsed client-side with the Web Streams API. Extracted samples validated against `HealthEntry` schema, deduplicated by metric+date, stored in localStorage. No server upload.
- Fitbit/Garmin/Oura: blocked; recorded in External Dependency Register.
- Core Motion: available for free personal-signing iOS builds via the existing Capacitor native bridge; no new code needed beyond enabling the motion entitlement.

### 10. Health analytics (Req 10)

Extend the existing trend chart in `ActivityDashboard.tsx` with:
- Monthly and custom date-range views.
- Activity calendar heat-map (SVG, 7-day rows).
- Personal bests computed on load from history.
- JSON/CSV export from health entries in localStorage (or Supabase if synced).
- Non-causal language enforced in copy: "on days with more sleep, steps tended to be higher" not "sleep improves steps".

### 11. Assistant (Req 11)

Extend `WellbeingCompanion.tsx` as the single assistant. Replace any AI call with a deterministic rule engine:
1. Read today's health entries.
2. Evaluate rules (hydration < 1500ml → water reminder; steps < 3000 at 3pm → movement prompt; etc.).
3. Produce ordered suggestion list with one-tap action links.
4. Persist dismissals/snoozes in `th-assistant-dismissals-v1` localStorage.
5. Native notifications scheduled via `@capacitor/local-notifications` when permission granted.
6. No paid inference; label as "personalised suggestions based on your logged activity".

### 12–13. Yoga (Req 12, 13)

`FirstPartyHero.tsx` and `ActivityTools.tsx` already surface the official catalogue. Add:
- Self-reported practice log: a simple form (programme, session type, duration, notes) stored in `th-yoga-log-v1` localStorage, surfaced in the programme detail screen.
- In-app journeys: five structured JSON journey definitions (Back & Neck Reset, Stress & Sleep Reset, etc.) rendered as day-by-day checklists. Completion stored locally.
- Attendance recording via provider handoff only; no fabricated attendance.

### 14. Hydration (Req 14)

The water log and undo are already in `ActivityDashboard.tsx`. Add:
- `HydrationSettings.tsx`: wake-up time, bedtime, reminder window, interval or smart mode, quiet hours.
- When settings saved, schedule recurring `@capacitor/local-notifications` using computed fire times.
- Clinician-restriction field: if set, suppress reminders above the limit and display a warning on the goal card.
- Weekly trend in the health analytics view.

### 15. Marathon ecosystem (Req 15)

`RaceExperience.tsx` and `sourceCatalog.ts` already have the three upcoming races. Add:
- Race countdown using the official dates.
- Personal race tracking: a "Track preparation" form linked to a training plan (Req 17).
- Registration handoff to official organiser page; no bib generation.
- Past races correctly separated.

### 16. GPS tracker (Req 16)

`GpsActivity.tsx` already covers the core loop. Add:
- Walk mode (no pace display cap).
- Kilometre splits array.
- Route recording consent toggle (shown before start); if consented, store encoded polyline in `th-gps-routes-v1`.
- Route visualisation: SVG polyline rendered from stored coords normalised to a viewport.
- Run history list (`RunHistory.tsx`) with per-activity detail, splits chart, weekly/monthly totals and personal bests (1K, 5K, 10K, longest).
- Activity export: JSON download of the activity record.
- Activity deletion with confirmation.

### 17. Training plans (Req 17)

New `TrainingPlan.tsx`:
- Form: target distance, target date, available days per week, current ability (beginner / intermediate).
- Plan generator: deterministic function producing `TrainingWeek[]` using standard periodisation (10% weekly volume rule, taper in final 2 weeks).
- Day-view: current week, today's session, link to GPS tracker if running session.
- Missed-workout rescheduling: mark session skipped → offered a catch-up day.
- Race countdown banner.
- Stored in `th-training-plan-v1` localStorage (and optionally Supabase when authenticated).

### 18. Challenges, achievements, leaderboards (Req 18)

New `ChallengesExperience.tsx`:
- Hardcoded challenge definitions (daily steps, weekly steps, run distance, yoga log, hydration, combined).
- Progress computed from health entries in localStorage.
- Join/leave stored in `th-challenges-v1`.
- `AchievementsExperience.tsx`: badge definitions keyed on thresholds; earned badges computed on load; local wallet with expiry.
- Leaderboard: opt-in users only; backed by `th_leaderboard_entries` Supabase table with privacy flag.
- Commercial rewards: blocked; recorded in External Dependency Register.

### 19. Parwah integration (Req 19)

No code changes beyond the existing handoff card in `page.tsx`. Document in External Dependency Register: "Parwah authorised API required for data sharing". Add a local family-reminder feature (name, next appointment date, medication reminder) stored in `th-family-reminders-v1`, clearly labelled as local-only with no health data exposure.

### 20. LoosenUp integration (Req 20)

Extend `WellbeingCompanion.tsx`:
- Mood check-in: 5-point emoji selector, stored in `th-mood-log-v1` with timestamp and optional note.
- Mood history: 7-day chart.
- Private journal: encrypted (AES-GCM, key derived from PIN via PBKDF2 in Web Crypto) entries in `th-journal-v1`.
- Crisis pathways: static verified links (iCall, Vandrevala Foundation Helpline) with appropriate labelling.
- Calm games and breathing: existing `GameGallery.tsx` and `HealthModes.tsx`.
- Cross-product data: blocked until authorised API; handoff only.

### 21. Nutrition (Req 21)

New `NutritionExperience.tsx`:
- Use USDA FoodData Central API (free, no key required for basic use) or a local bundled Indian food table (CSV, bundled in the repo) as primary source.
- Food search, serving sizes, macros, meal categories, favourites, daily log stored in `th-nutrition-log-v1`.
- Weekly trends and goal (calorie target, protein target).
- Dietitian callback: form posting to a Supabase `th_consultation_requests` table; display confirmation from server response only; blocked on actual provider until authorised.

### 22. TH+ Play (Req 22)

Implemented `SportsPlayExperience.tsx`:
- Sport picker, city/neighbourhood, date, time, duration, player count and optional budget.
- Save and remove local game plans in `times-health-play-plans-v1`; calculate an explicitly estimated per-player split.
- User-initiated WhatsApp invitation share; it is a group invitation, not a reservation.
- Hudle app handoff for its live multi-city venue inventory and slot booking.
- Huddle Arena directory with six published grounds across Mumbai, Ahmedabad and Vadodara; call/email handoff for current availability and prices.
- Provider confirmations, inventory, checkout and payments remain external; no fabricated slots, prices or bookings.

### 23. Memberships and payments (Req 23)

Extend the existing membership page:
- Define membership concepts clearly as "proposed" with entitlement rules documented.
- No feature gating behind simulated payment.
- Voucher entry form posts to `th_voucher_redemptions` Supabase table; validation on server; blocked on fulfilment partner.
- Partner benefits: static catalogue from External Dependency Register; no live voucher retrieval until authorised.

### 24. Profile, settings, notifications (Req 24)

New `ProfileExperience.tsx`, `SettingsExperience.tsx`, `NotificationCentre.tsx`:
- Profile reads from `th_profiles` via Data API.
- Settings persisted to `th_profiles` (language, units) and localStorage (animation, autoplay).
- Notification centre: `th_notifications` Supabase table, read/unread, deep-link routing, quiet hours, snooze stored in `th-notification-prefs-v1`.
- Native notifications via `@capacitor/local-notifications`.

### 25. Native apps and installation (Req 25)

- Fix `react-dom` version mismatch: pin both `react` and `react-dom` to `19.3.1`.
- Android APK: `mobile/prepare-native.py` already builds the wrapper; add `--release` flag with stable keystore (env `ANDROID_KEYSTORE_*`).
- iOS: `mobile/prepare-native.py` with free personal-signing; document exact Xcode steps and blocker (paid team required for HealthKit entitlement in App Store). Web Clip remains clearly documented as a shortcut, not a native app.
- Installation page (`GetApp.tsx`): one entry per platform, verify file availability before showing download, explain Web Clip vs native, explain signing limitations.

### 26. Backend and security (Req 26)

New `app/api/data/route.ts` (Supabase JWT-authenticated):
- CRUD for `th_profiles`, `th_health_entries`, `th_activities`, `th_training_plans`, `th_challenges_progress`, `th_notifications`, `th_consultation_requests`, `th_voucher_redemptions`, `th_leaderboard_entries`.
- Row-level security (RLS) policies: `auth.uid() = user_id` on every table.
- Input validation at every boundary using Zod.
- Origin check (same as account route).
- Rate limit via `th_api_rate_limits` table.
- CSRF via `SameSite=strict` cookie already in place.
- Secrets: all in env vars; no signing keys in repo.
- Audit log: `th_audit_log` for consent changes and deletions.
- Legacy blob migration: document in External Dependency Register (migration requires environment access).

### 27. Offline and performance (Req 27)

- Add `next-pwa` or a manual service worker that caches the app shell, fonts and critical routes.
- `Cache-Control: no-store` on all API routes.
- Private cache: service worker must not cache authenticated data.
- Lazy-load images with `loading="lazy"` on non-priority images.
- Remove unused `lucide-react` icons (tree-shake via named imports — already done).
- Fix stray `package-lock.json` in home dir.
- CI: Lighthouse CI on critical routes with performance, accessibility and PWA scores.

### 28. Analytics, admin and CI (Req 28)

- Analytics: use Cloudflare Web Analytics (zero-cost, privacy-preserving, already available via CF account) for page views and core web vitals. Never send health metric values.
- Admin: basic protected route `/admin` behind a Supabase service-role check; content tables editable.
- CI: add test scripts for each module; extend `consolidated-qa.yml` with Playwright journey tests for auth, GPS, hydration and training plan flows.

### 29. Deployment (Req 29)

- Cloudflare Pages: `wrangler.jsonc` already configured. Verify D1 and Worker bindings via `wrangler d1 info`.
- GitHub Actions: existing `ios-testflight.yml` and `times-health-mobile.yml` for native builds.
- Production smoke test: extend `consolidation-smoke.mjs` to cover all public routes, auth redirect, and no broken images.

### 30. Traceability register (Req 30)

New `docs/REQUIREMENTS_TRACEABILITY.md` with the full table from the audit. Updated on each completed task.

---

## Error Handling

- API routes return `{error: string}` with appropriate HTTP status; the UI shows the message via `role="alert"`.
- Health sync failures surface inline with retry; they never silently suppress data.
- GPS errors surface per-error codes (permission denied, unavailable, timeout) with recovery steps.
- Missing health readings shown as `—`; never `0`.
- Broken images fall back to `ServiceArtwork` SVG; CI asserts no broken image URLs.
- Offline: service worker returns cached shell; API calls queue and retry on reconnect.

---

## Testing Strategy

| Layer | Tool | Scope |
|---|---|---|
| Unit | Node test runner (`node --test`) | Rule engine, plan generator, deduplication, splits calculation |
| API | Node test runner + fetch | Account route, data route, rate limiting |
| Browser E2E | Playwright (already in CI) | Auth flow, GPS tracker, hydration, training plan, journey completion |
| Visual layout | Playwright screenshot | All breakpoints 320px–1440px |
| Accessibility | Playwright + axe-core | Every consumer route |
| Offline | Playwright service worker intercept | Offline shell, reconnect recovery |
| Native build | GitHub Actions `times-health-mobile.yml` | APK build success, iOS build success |
| CI smoke | `consolidation-smoke.mjs` | All public routes, no broken images, no acquisition on ineligible UA |

Property-based tests are not suitable for the UI rendering, CRUD and configuration nature of most requirements. The GPS distance calculation (Haversine) and plan progression rules warrant parameterised example tests with boundary inputs rather than property-based generation.

---

## External Dependency Register (Initial)

| ID | Feature | Blocked on | Responsible party | Safe alternative |
|---|---|---|---|---|
| EXT-01 | Live yoga class attendance | Authorised class provider API | Times Health+ programme team | Self-reported practice log |
| EXT-02 | Race registration and bib | Official race organiser integration | Times Internet marathon team | Provider handoff + self-tracked training |
| EXT-03 | Official race results and certificates | Timing provider API | Race timing partner | App-recorded GPS summary (clearly labelled) |
| EXT-04 | Payments (membership, race) | Authorised payment gateway | Product/finance team | Provider handoff; no entitlement activation |
| EXT-05 | Fitbit/Garmin/Oura/WHOOP | Commercial API agreements | Each provider | Manual import / XML import |
| EXT-06 | Parwah cross-product data API | Authorised integration between products | Parwah product team | Local family reminder; handoff to Parwah |
| EXT-07 | LoosenUp cross-product data API | Authorised integration between products | LoosenUp product team | In-app calm tools; handoff to LoosenUp |
| EXT-08 | Indian food database (licensed) | Licensed source at ₹0 | Nutrition data provider | Bundled local estimate table (labelled) |
| EXT-09 | Venue booking (TH+ Play) | Authorised live inventory/booking API and commercial permission | Hudle / Huddle Arena / other venue partners | Local game planning, published Huddle venue directory, Hudle app handoff and Huddle call/email handoff; no simulated slot or payment |
| EXT-10 | Partner benefits (PharmEasy, Sony LIV, etc.) | Commercial partnership agreements | Times Prime / partners | Static catalogue; link to partner |
| EXT-11 | Paid Apple developer team (HealthKit, App Store) | Apple Developer Program membership | Developer | Free personal-signing build; Core Motion; XML import |
| EXT-12 | Commercial rewards fulfilment | Authorised rewards partner | Rewards team | Local non-monetary badges |
| EXT-13 | Legacy public blob migration | Environment access + verified migration | Ops / developer | Block sensitive features until migrated |
| EXT-14 | Dietitian consultation backend | Authorised provider integration | Dietitian network | Callback request form → Supabase table |
| EXT-15 | Google SMS / OTP (beyond Supabase) | No new spend needed; Supabase OTP is free tier | — | Supabase OTP is the solution |
---

## Correctness Properties

Library: `fast-check` (npm devDependency, zero cost), run through Node's test runner in `scripts/properties.test.mjs` (compiled with `--experimental-strip-types` as in existing CI). Each property runs ≥ 100 generated cases. These cover the deterministic-logic requirements; rendering, CRUD and configuration behaviour is covered by the example/integration/browser tests named in the Testing Strategy.

### Property 1: Missing-data invariant

For any generated set of health entries, the dashboard renderer never emits a numeric 0 for a metric with no entry.

**Validates: Requirements 7.2**

### Property 2: Merge idempotence

For any sequence of native and manual entries, applying the sync merge twice yields the same result as applying it once, and the native source label survives.

**Validates: Requirements 8.2, 8.3**

### Property 3: Day-key timezone mapping

For any UTC timestamp, the Asia/Kolkata day key is between the UTC day key of that instant and the next day, and the mapping is total (no timestamp maps to an invalid date).

**Validates: Requirements 8.5**

### Property 4: Aggregation consistency

For any set of daily entries, the weekly and monthly aggregates equal the sum of their daily values, and custom date-range sums include exactly the entries in range.

**Validates: Requirements 10.1, 14.3**

### Property 5: Deterministic assistant

For any user state, the suggestion engine produces the same ordered list, and any dismissed suggestion is absent for that occurrence while remaining for subsequent days.

**Validates: Requirements 11.1, 11.3**

### Property 6: Journey completion idempotence

Marking a journey day complete any number of times produces exactly one completion record.

**Validates: Requirements 13.4**

### Property 7: Hydration sum

For any generated sequence of add/undo operations, the displayed total equals the sum of remaining log entries, and the total is within [0, 15000].

**Validates: Requirements 14.1**

### Property 8: GPS distance symmetry and bounds

For any two generated points, d(a,b) = d(b,a); d(a,a) = 0; the jump filter never accepts a point pair whose implied speed exceeds 12 m/s; the sum of kilometre splits approximates total distance within tolerance.

**Validates: Requirements 16.2, 16.4**

### Property 9: Training safety progression

For any generated plan, week-over-week volume never increases by more than 10%, the final two weeks taper, and every calendar day has exactly one assigned workout or rest.

**Validates: Requirements 17.1, 17.2**

### Property 10: Challenge progress from real entries only

For any entry set and challenge, progress is a monotone non-decreasing function of recorded entries, and zero entries yield zero progress.

**Validates: Requirements 18.1, 18.4**

### Property 11: Nutrition macro sums

For any generated meal of items, meal totals equal the sum of item macros scaled by serving size.

**Validates: Requirements 21.1**

### Property 12: Entitlement non-activation

For any client-side input, no paid entitlement activates without a verified server-side entitlement record.

**Validates: Requirements 23.2, 23.3**

### Property 13: Row-level security access matrix

For any two distinct users and any row, user A's read/write of user B's data is denied — matching the reference access matrix.

**Validates: Requirements 26.1, 26.2**

### Property 14: Auth response indistinguishability and rate bounding

For any generated pair (existing number, non-existing number), the OTP-start response is byte-identical; for any burst of OTP requests, the number of accepted requests never exceeds the configured limit within the window.

**Validates: Requirements 4.2, 4.6**

### Property 15: XML import round trip

For any generated set of samples, export → import yields the same values with duplicates removed and units converted consistently (round trip).

**Validates: Requirements 9.3, 7.5**
