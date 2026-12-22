# Implementation Plan: Times Health+ Complete Ecosystem

## Overview

Implementation-only checklist covering all 30 requirements. Property tests map one-to-one to the design's Correctness Properties (P1–P15) via `scripts/properties.test.mjs` (fast-check, ≥100 iterations each). Language: TypeScript (Next.js 16) and Node .mjs test scripts, matching the existing stack.

## Tasks
## 1. Foundation and dependency repair

- [ ] 1.1 Align `react` and `react-dom` to 19.3.1, regenerate `package-lock.json`, verify `npm run build` and `npm run typecheck`. _Requirements: 26.3_
- [ ] 1.2 Add `fast-check` as devDependency; add `npm run test:props` script running `node --experimental-strip-types scripts/properties.test.mjs`. _Requirements: 28.3_
- [ ] 1.3 Remove stray `~/package-lock.json` (home dir) that confuses the Turbopack root warning. _Requirements: 27.3_
- [ ] 1.4 Create `docs/REQUIREMENTS_TRACEABILITY.md` initial register with all 30 requirements and current statuses. _Requirements: 30.1_

## 2. Property test harness (P1–P15)

- [ ] 2.1 Extract pure logic into `app/times-health/[[...section]]/lib/`: `healthStore.ts` (merge/dedup/day-key), `hydration.ts`, `gpsMath.ts` (distance/filter/splits), `trainingPlan.ts` (generator), `assistantRules.ts`, `nutritionMath.ts`, `entitlements.ts`, `challengeProgress.ts`, `xmlImport.ts`. _Requirements: 7, 8, 9, 10, 11, 13, 14, 16, 17, 18, 21, 23_
- [ ] 2.2 Write property tests P1 (missing-never-zero), P7 (hydration sum/undo), P8 (GPS symmetry + jump filter + splits) in `scripts/properties.test.mjs`. _Requirements: 7.2, 14.1, 16.2, 16.4_
- [ ] 2.3 Write property tests P2 (merge idempotence), P3 (timezone day-key), P4 (aggregation consistency). _Requirements: 8.2, 8.3, 8.5, 10.1_
- [ ] 2.4 Write property tests P5 (deterministic assistant), P6 (journey completion idempotence), P10 (challenge progress monotonicity). _Requirements: 11.1, 11.3, 13.4, 18.1_
- [ ] 2.5 Write property tests P9 (training 10% rule/taper), P11 (macro sums), P12 (entitlement non-activation), P13 (RLS access matrix against a local reference model), P14 (auth indistinguishability + rate bound), P15 (XML import round trip). _Requirements: 17.1, 17.2, 21.1, 23.2, 23.3, 26.1, 26.2, 4.2, 4.6, 9.3, 7.5_

## 3. Auth hardening and account lifecycle

- [ ] 3.1 Add `th_otp_attempts` rate-limit table check in `/api/account` POST start/verify (5 per 15 min per number). _Requirements: 4.6_
- [ ] 3.2 Make OTP-start responses byte-identical for existing and non-existing numbers (integrate P14 test). _Requirements: 4.2_
- [ ] 3.3 Implement refresh-token session renewal in `GET /api/account`. _Requirements: 4.4_
- [ ] 3.4 Implement account recovery (OTP re-verification then PIN reset) and logout revocation. _Requirements: 4.5_
- [ ] 3.5 Implement `DELETE /api/account` with audit log entry and 30-day deletion. _Requirements: 4.9, 26.2_
- [ ] 3.6 Add Google/email OAuth behind env-var feature flags; hide when unconfigured. _Requirements: 4.10_
- [ ] 3.7 Separate preview vs verified account badge in `AccountExperience.tsx`; gate sensitive features. _Requirements: 4.8_

## 4. Data API and backend security

- [ ] 4.1 Create Supabase tables with RLS (`auth.uid() = user_id`): `th_profiles`, `th_health_entries`, `th_activities`, `th_training_plans`, `th_challenges_progress`, `th_notifications`, `th_consultation_requests`, `th_voucher_redemptions`, `th_leaderboard_entries`, `th_audit_log`, `th_api_rate_limits`. _Requirements: 26.1, 26.2_
- [ ] 4.2 Implement `app/api/data/route.ts`: origin check, Zod validation, JWT auth, idempotent writes, rate limiting. _Requirements: 26.2, 26.3_
- [ ] 4.3 Add consent endpoints (grant/withdraw with audit). _Requirements: 5.4, 26.2_
- [ ] 4.4 Add data export (JSON/CSV) and deletion endpoints. _Requirements: 10.3, 4.9, 26.2_
- [ ] 4.5 Document legacy public-blob migration as EXT-13 in the register; block sensitive features until migrated. _Requirements: 26.5_

## 5. Onboarding and profile

- [ ] 5.1 Build `OnboardingFlow.tsx` wizard (language, intro, name, birth year, gender, activity, goals, activities, notifications) with skip/resume/edit, writing to `th_profiles`. _Requirements: 5.1, 5.2, 5.3_
- [ ] 5.2 Implement consent steps with timestamps and withdrawal. _Requirements: 5.4_
- [ ] 5.3 Build `ProfileExperience.tsx` (details, goals, permissions, export, deletion, support). _Requirements: 24.1_
- [ ] 5.4 Build `SettingsExperience.tsx` (language, units, notifications, autoplay, Wi-Fi-only, accessibility, reduced motion, theme, version, terms). _Requirements: 24.2_

## 6. Health dashboard and sync

- [ ] 6.1 Extend `ActivityDashboard.tsx` metrics: heart rate, BP, weight, height, BMI, SpO2, resting HR (manual), with source, timestamps, sync stamps, units. _Requirements: 7.1_
- [ ] 6.2 Implement stale-data detection and missing-data placeholders (wire to P1). _Requirements: 7.2, 7.3_
- [ ] 6.3 Implement manual entry edit/delete, per-metric goals, unit selection. _Requirements: 7.4_
- [ ] 6.4 Implement duplicate prevention (wire to P2). _Requirements: 7.5_
- [ ] 6.5 Implement permission-denied states with platform recovery paths. _Requirements: 7.7_
- [ ] 6.6 Rework sync loop using extracted `healthStore.ts` (visibility-gated, backoff retry, queue). _Requirements: 8.1, 8.6_
- [ ] 6.7 Implement opt-in cloud sync of local history to `th_health_entries`. _Requirements: 8.2, 26.1_
- [ ] 6.8 Build Apple Health XML import (client-side parse, dedup, unit conversion; no upload). _Requirements: 9.3_

## 7. Analytics

- [ ] 7.1 Add monthly/custom-range views, activity calendar, personal bests, consistency. _Requirements: 10.1_
- [ ] 7.2 Enforce non-causal correlation wording. _Requirements: 10.2_
- [ ] 7.3 Implement JSON/CSV export with source filter. _Requirements: 10.3_
- [ ] 7.4 Accessible chart alternatives (table + aria). _Requirements: 10.4_

## 8. Assistant and notifications

- [ ] 8.1 Implement `assistantRules.ts` engine in `WellbeingCompanion.tsx`: one-tap actions, explanations, dismiss/snooze/modify. _Requirements: 11.1, 11.2, 11.3_
- [ ] 8.2 Add reminder types (movement, stand, hydration, BP logging, medication, sleep, appointment, checkup, family, race, yoga, nutrition). _Requirements: 11.4_
- [ ] 8.3 Add sensor-vs-scheduled distinction and no-diagnosis guard. _Requirements: 11.4, 11.5_
- [ ] 8.4 Build `NotificationCentre.tsx` (inbox, read/unread, deep links, quiet hours, frequency, snooze). _Requirements: 24.3_
- [ ] 8.5 Wire `@capacitor/local-notifications` scheduling with permission fallback. _Requirements: 24.3, 24.4_

## 9. Yoga, journeys, hydration

- [ ] 9.1 Yoga self-reported practice log with history (localStorage, labelled). _Requirements: 12.3_
- [ ] 9.2 Journey definitions (5 journeys) with day progression, catch-up, completion history, next recommendation. _Requirements: 13.3, 13.4_
- [ ] 9.3 Library search/filters/no-results (English + Hindi terms) over implemented content. _Requirements: 13.1, 13.2_
- [ ] 9.4 `HydrationSettings.tsx`: wake/bed times, windows, intervals, quiet hours, fluid-restriction respect. _Requirements: 14.2, 14.3_
- [ ] 9.5 Hydration notification permission handling and in-app fallback. _Requirements: 14.4_

## 10. Marathon, GPS, training

- [ ] 10.1 Race countdown, eligibility and handoff-only registration in `RaceExperience.tsx`. _Requirements: 15.1, 15.2, 15.3_
- [ ] 10.2 Personal race tracking (self-labelled) linked to training plan. _Requirements: 15.4_
- [ ] 10.3 GPS: walk mode, splits, route consent + recording, route SVG visualisation, elevation. _Requirements: 16.1, 16.2, 16.6_
- [ ] 10.4 GPS: pause/resume/discard/finish confirmations, interruption recovery, offline persistence. _Requirements: 16.3, 16.4_
- [ ] 10.5 `RunHistory.tsx`: summaries, weekly/monthly, PBs, export, share, delete. _Requirements: 16.5_
- [ ] 10.6 `TrainingPlan.tsx` generator + view (wire to P9). _Requirements: 17.1, 17.3, 17.4_
- [ ] 10.7 Missed-workout rescheduling and adjustment. _Requirements: 17.2_

## 11. Challenges, achievements, leaderboards

- [ ] 11.1 `ChallengesExperience.tsx` with genuine progress from entries (wire to P10). _Requirements: 18.1_
- [ ] 11.2 `AchievementsExperience.tsx`: badges, tiers, wallet, duplicate prevention. _Requirements: 18.2_
- [ ] 11.3 Opt-in leaderboard with privacy flag, empty/failure states. _Requirements: 18.4_
- [ ] 11.4 Record EXT-04/12 blockers; referral link only. _Requirements: 18.3, 18.5_

## 12. Parwah, LoosenUp, nutrition, play

- [ ] 12.1 Local family reminders (no health data exposure) + Parwah handoff. _Requirements: 19.1, 19.2, 19.3_
- [ ] 12.2 LoosenUp: mood check-in + history, private journal (Web Crypto AES-GCM), crisis pathways, in-app calm. _Requirements: 20.1, 20.2, 20.3, 20.4_
- [ ] 12.3 `NutritionExperience.tsx`: bundled Indian food table (labelled), search, logging, favourites, trends, safe goals. _Requirements: 21.1, 21.2, 21.3_
- [ ] 12.4 Dietitian callback request to `th_consultation_requests` (confirm on accepted submission). _Requirements: 21.4_
- [ ] 12.5 `PlayExperience.tsx`: sport/group/scheduling, no fabricated bookings, cost estimates. _Requirements: 22.1, 22.2, 22.3_

## 13. Memberships, home, UI/UX polish

- [ ] 13.1 Membership page: accurate entitlement rules, state display, renewal reminders, proposed-status labelling. _Requirements: 23.1, 23.4_
- [ ] 13.2 Voucher endpoint with server validation and atomic single-use. _Requirements: 23.3_
- [ ] 13.3 Home dynamic states from `th_profiles` + local data. _Requirements: 6.1, 6.2, 6.3_
- [ ] 13.4 Offline home state with cached shell. _Requirements: 6.4, 27.1_
- [ ] 13.5 Responsive audit: safe areas, 44px targets, contrast, overflow at 320px+, orientations. _Requirements: 1.1, 1.3, 1.6_
- [ ] 13.6 Back navigation and redirect-loop elimination on all screens. _Requirements: 1.2_
- [ ] 13.7 Loading/empty/error/offline states for every data-driven section. _Requirements: 1.4_
- [ ] 13.8 Reduced-motion and animation gating (off-screen rAF stop). _Requirements: 1.5, 3.2, 3.3_
- [ ] 13.9 Image fallback to ServiceArtwork on error; CI URL check. _Requirements: 2.1, 2.5_
- [ ] 13.10 Past-event imagery labelling and independent-concept disclosure. _Requirements: 2.2, 2.3_

## 14. Native apps and installation

- [ ] 14.1 Standardise icons/splash/profile across web and `mobile/`. _Requirements: 2.4, 25.1_
- [ ] 14.2 Android release APK with stable keystore, checksum, install docs. _Requirements: 25.1_
- [ ] 14.3 iOS build path with free personal signing; record EXT-11 blocker exactly. _Requirements: 25.2_
- [ ] 14.4 Installation page: availability-verified downloads, native-vs-web explanation, no duplicates. _Requirements: 25.3_
- [ ] 14.5 Native capability wiring: Core Motion, HealthKit, Health Connect, notifications, GPS, permission recovery. _Requirements: 25.4_
- [ ] 14.6 Verify acquisition policy unchanged (empty manifest). _Requirements: 25.5_

## 15. Offline, performance, analytics, admin

- [ ] 15.1 Service worker: app shell cache, versioning, invalidation, private-cache protection. _Requirements: 27.1, 27.2_
- [ ] 15.2 Image lazy-loading, bundle audit, layout-shift check. _Requirements: 27.3_
- [ ] 15.3 Cloudflare Web Analytics integration (no health values). _Requirements: 28.1_
- [ ] 15.4 Admin route with role check and content management. _Requirements: 28.2_

## 16. CI, deployment, verification

- [ ] 16.1 Extend `consolidated-qa.yml`: props tests, new journey/browser tests, accessibility (axe), visual regression, Lighthouse. _Requirements: 28.3, 28.4_
- [ ] 16.2 Extend smoke to all routes, auth, downloads, broken images/CTAs. _Requirements: 29.3_
- [ ] 16.3 Deploy verified commit to Cloudflare; verify domain, HTTPS, Worker/D1 bindings, no unauthorised gating. _Requirements: 29.1_
- [ ] 16.4 Alternate domain redirect preserving path/query, no loops. _Requirements: 29.2_
- [ ] 16.5 Rollback procedure documented and tested. _Requirements: 29.4_
- [ ] 16.6 Update traceability register with statuses, evidence, and external dependency register finalisation. _Requirements: 30.1, 30.2, 30.3, 30.4_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.5"] },
    { "id": 3, "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "4.1", "4.2"] },
    { "id": 4, "tasks": ["4.3", "4.4", "4.5"] },
    { "id": 5, "tasks": ["5.1", "5.2", "5.3", "5.4", "6.1", "6.2", "6.3"] },
    { "id": 6, "tasks": ["6.4", "6.5", "6.6", "6.7", "6.8", "7.1", "7.2", "7.3", "7.4"] },
    { "id": 7, "tasks": ["8.1", "8.2", "8.3", "8.4", "8.5", "9.1", "9.2", "9.3", "9.4", "9.5"] },
    { "id": 8, "tasks": ["10.1", "10.2", "10.3", "10.4", "10.5", "10.6", "10.7", "11.1", "11.2", "11.3", "11.4"] },
    { "id": 9, "tasks": ["12.1", "12.2", "12.3", "12.4", "12.5", "13.1", "13.2", "13.3", "13.4"] },
    { "id": 10, "tasks": ["13.5", "13.6", "13.7", "13.8", "13.9", "13.10", "14.1", "14.2", "14.3", "14.4", "14.5", "14.6"] },
    { "id": 11, "tasks": ["15.1", "15.2", "15.3", "15.4"] },
    { "id": 12, "tasks": ["16.1", "16.2", "16.3", "16.4", "16.5", "16.6"] }
  ]
}
```

## Notes

- Do not weaken or skip legitimate failing tests to pass CI (Requirement 28.4).
- Blocked commercial features stay handoff-only and are recorded in the External Dependency Register (design doc) and `docs/REQUIREMENTS_TRACEABILITY.md`.
- Zero additional expenditure is a hard constraint on every task.
