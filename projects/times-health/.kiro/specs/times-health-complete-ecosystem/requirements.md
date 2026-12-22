# Requirements Document

## Introduction

This specification defines the completion of the Times Health+ ecosystem: a responsive web application, mobile web experience, native Android and iOS preview builds, and a unified backend — delivered at zero additional expenditure, reusing existing Cloudflare, Supabase, Vercel and GitHub infrastructure.

The current implementation is a partially functional, honest preview: public service discovery, local-device health logging, foreground GPS tracking, and an unconfigured Supabase phone+OTP+PIN authentication service. This spec covers the entire master directive (Phases 1–24), including the features that cannot be genuinely completed without authorised external providers. Where a commercial or provider dependency blocks genuine functionality (payments, live class attendance, official race results, commercial rewards, partner benefits), the system SHALL implement an honest provider-handoff pattern and record the exact blocker, and SHALL NOT fabricate confirmations, bookings, payments or readings.

Non-negotiable constraints (apply to every requirement):

- Zero additional expenditure; no paid API credits or new accounts.
- No fabricated health readings, doctors, bookings, payments, race results or activity.
- No non-functional buttons or misleading success states.
- Mobile-first design; no duplicated functionality; one unified assistant entry point.
- All CI checks pass; every completed feature is functionally tested.

## Glossary

- **Times Health+**: the consumer wellness application defined by this spec (an independent portfolio concept, not an authorised Times Internet product).
- **Web App**: the Next.js application served at /times-health, including mobile web.
- **Native Apps**: the Capacitor-wrapped Android APK and iOS builds from `mobile/`.
- **Account Service**: the /api/account route backed by Supabase Auth.
- **Health Sync Engine**: client logic that reads native health stores (Apple HealthKit, Android Health Connect) and merges them with manual entries.
- **Data Store**: the authenticated, user-scoped Supabase persistence layer for account-scoped data.
- **My Wellbeing**: the single daily tracker and next-action hub (technical name: daily action hub).
- **GPS Tracker**: the foreground location-based run/walk recorder.
- **External Provider**: any third-party service (yoga programme, race organiser, diagnostics, pharmacy, Parwah, LoosenUp) reached via a clearly marked handoff.
- **Provider Handoff**: an outbound link to an External Provider with accurate destination labelling; never an integrated checkout.
- **Blocked Dependency**: a requirement that cannot be genuinely fulfilled without an authorised external service or purchased resource; recorded in the External Dependency Register with the responsible party.
- **Health Reading**: any metric value with a source, timestamp and unit; a missing reading is never zero.
- **Verified Release**: a store listing whose publisher, identifier, availability and installability have been documented per `acquisitionPolicy.ts`; the release manifest is currently empty by design.
- **Official Source**: the authoritative first-party snapshot catalogued in `sourceCatalog.ts` with a verification date.

## Requirements

### Requirement 1: Platform shell, navigation and responsive experience

**User Story:** As a mobile user, I want a fast, responsive, accessible shell so that I can use every feature comfortably on any device.

The Web App shall present a single coherent mobile-first shell with header/bottom navigation, safe-area support, and no inter-screen redirect loops.

#### Acceptance Criteria

1.1 THE Web App SHALL render every route without horizontal overflow, overlapping cards or clipped controls at 320px, standard and large iPhone, standard and large Android, tablet portrait/landscape, laptop and desktop widths.

1.2 THE Web App SHALL provide intuitive back navigation on every detail screen, and WHEN a user navigates between internal sections, THE Web App SHALL transition directly without an unnecessary redirect or intermediate screen.

1.3 WHEN a device has notches or safe areas, THE Web App SHALL respect safe-area insets on all fixed navigation and control surfaces.

1.4 THE Web App SHALL display meaningful loading, empty, error and offline states for every data-driven section, and never a blank or silently failing panel.

1.5 WHILE reduced-motion is enabled, THE Web App SHALL disable non-essential animation and retain full functionality.

1.6 THE Web App SHALL maintain consistent typography, spacing, contrast (WCAG AA) and touch-target sizes (minimum 44px) across all screens and orientations.

1.7 THE Web App SHALL keep one unified assistant entry point and one daily action hub, with no duplicate or competing tracker implementations.

### Requirement 2: Brand fidelity and imagery

**User Story:** As a Times Health+ visitor, I want authentic brand identity and verified imagery so that I can trust what I see.

The Web App shall use accurate Times Health+ brand identity and Official Source imagery.

#### Acceptance Criteria

2.1 THE Web App SHALL render only images whose source URL is catalogued in `sourceCatalog.ts` with a verification date, and WHEN an image fails to load, THE Web App SHALL show a styled placeholder instead of a broken image.

2.2 THE Web App SHALL label past-event photographs as past-event imagery and SHALL NOT present them as upcoming-edition assets.

2.3 THE Web App SHALL display the independent-concept disclosure on every consumer route, distinguishing the portfolio concept from an authorised Times Internet product.

2.4 THE Web App and Native Apps SHALL use a standardised favicon, application icon, splash screen and installation profile name (Times Health+), and SHALL remove outdated logos and inconsistent colour schemes.

2.5 WHEN any image URL in the catalogue breaks, THE Web App SHALL fall back to a ServiceArtwork/SVG illustration and surface the failure in CI image checks.

### Requirement 3: Cinematic and interactive design

**User Story:** As a wellness user, I want motion and interactive visuals that aid my routine so that the experience feels alive without getting in the way.

The Web App shall provide motion-based, interactive wellness visuals that improve usability without obstructing actions.

#### Acceptance Criteria

3.1 THE Web App SHALL provide interactive yoga pose illustrations, guided breathing animation, relaxation environments, route and elevation visualisations, and achievement/race visualisations where genuine data or authorised content exists.

3.2 WHEN any animation would obscure an essential action or run off-screen, THE Web App SHALL stop or remove it.

3.3 THE Web App SHALL respect reduced-motion preferences and minimise animation-driven battery and CPU cost (no always-running rAF loops for off-screen elements).

3.4 WHILE a real task is active (GPS recording, video playback), THE Web App SHALL NOT trigger unrelated cinematic motion.

### Requirement 4: Authentication and account security

**User Story:** As a member, I want secure mobile-and-PIN authentication so that my health data is protected.

The Account Service shall provide verified mobile authentication with a four-digit PIN, secure sessions, revocation and recovery.

#### Acceptance Criteria

4.1 WHEN a user submits a valid Indian mobile number and four-digit PIN with mode signup, THEN the Account Service SHALL start an SMS OTP verification via Supabase and SHALL NOT create a session before OTP success.

4.2 WHEN a user submits a valid mobile number and PIN with mode signin, THEN the Account Service SHALL send an OTP only to an existing number and SHALL return an indistinguishable response for non-existent numbers (no account enumeration).

4.3 WHEN the six-digit OTP verifies, THEN the Account Service SHALL exchange the PIN-derived credential, set httpOnly, secure, sameSite=strict access and refresh cookies, and return the signed-in state.

4.4 WHEN a session expires or the access token is rejected, THEN the Account Service SHALL refresh or clear the session without an unhandled error.

4.5 THE Account Service SHALL implement logout (cookie clearing and token revocation), account recovery (PIN reset through OTP re-verification), and session revocation from the profile screen.

4.6 THE Account Service SHALL rate-limit OTP request and verification attempts per number and per origin (configurable, at minimum 5 attempts per 15 minutes per number) and SHALL reject cross-origin requests.

4.7 WHEN Supabase environment variables are absent or malformed, THEN the Account Service SHALL report `configured:false` and the Account UI SHALL show an honest availability message while public browsing remains possible.

4.8 THE Web App SHALL separate unverified preview accounts from verified accounts and SHALL NOT expose sensitive health-record features to unverified accounts.

4.9 WHEN a user requests account deletion, THEN the Account Service SHALL delete account data and revoke sessions within 30 days, and SHALL confirm completion.

4.10 The Web App SHALL support Google OAuth and email authentication using existing authorised Supabase credentials where configured; IF no authorised provider credentials exist, THEN these methods SHALL remain hidden rather than shown as broken options.

### Requirement 5: Onboarding

**User Story:** As a new member, I want guided bilingual onboarding so that my experience is personalised from day one.

The Web App shall provide a resumable, bilingual onboarding flow collecting preferences and consent.

#### Acceptance Criteria

5.1 WHEN a new user first signs in, THEN the Web App SHALL offer an onboarding flow with English and Hindi language selection, introductions to Yoga, Marathon and Diet, name, optional birth year, optional gender, activity level, goals, preferred activities and notification preferences.

5.2 THE Web App SHALL allow skipping, resuming, and later editing of all onboarding preferences from the profile screen.

5.3 WHEN an existing user with completed onboarding signs in, THEN the Web App SHALL bypass onboarding and route directly to the personalised home.

5.4 THE Web App SHALL collect separate consent for health-data use and family-data access, store consent records with timestamps, and honour consent withdrawal.

### Requirement 6: Personalised home experience

**User Story:** As a returning member, I want a homepage reflecting my actual state so that the next best action is always obvious.

The Web App shall render dynamic homepage states derived from actual user state.

#### Acceptance Criteria

6.1 WHEN a user has incomplete onboarding, THEN the home SHALL surface the next onboarding step as the primary action.

6.2 THE Web App SHALL render distinct, honest home states for new users, free users, users with active memberships, expiring memberships, expired memberships, returning inactive users, users with ongoing training plans, registered race participants and offline users, derived from real account and device state.

6.3 THE home SHALL present a personalised greeting, contextual next best action, today's health summary, free daily wellness plan, next race countdown, training progress, hydration quick logging, streaks and recent activity — each derived from actual user data, and SHALL omit any card whose data does not exist instead of showing fabricated content.

6.4 WHEN the device is offline, THEN the home SHALL render the last-cached state with a visible offline indicator.

6.5 THE home SHALL keep the My Wellbeing hub compact and above flagship cards, per the consumer engagement design rule.

### Requirement 7: Unified health dashboard

**User Story:** As a health-conscious user, I want one complete health dashboard so that I understand my daily metrics and trends.

The Web App shall provide a health dashboard covering all supported metrics with accurate source, timestamp and trend handling.

#### Acceptance Criteria

7.1 THE dashboard SHALL display for each supported metric (steps, walking/running distance, active calories, active minutes, exercise duration, sleep duration, hydration, plus device-supported heart rate, resting heart rate, HRV, blood oxygen, respiratory rate, blood pressure, weight, height, BMI, stand breaks, flights climbed, nutrition and workout history): the latest reading, source identification, measurement timestamp, last synchronisation timestamp and unit.

7.2 WHEN a reading is missing, THEN the dashboard SHALL show a no-data state and SHALL NEVER display zero for a missing reading.

7.3 WHEN data is stale (older than a configurable age per metric), THEN the dashboard SHALL mark the reading as stale with its age.

7.4 THE dashboard SHALL support manual entry, editing and deletion of manual entries, personal goals, unit selection, and historical trends (7/30 days minimum, weekly, monthly and annual aggregation).

7.5 THE dashboard SHALL prevent duplicate entries for the same metric, source and timestamp window.

7.6 THE dashboard SHALL label estimated calories as estimates and SHALL NOT infer clinical measurements (blood pressure, SpO2, HRV) from cameras or unrelated sensors.

7.7 WHEN a permission is denied, THEN the dashboard SHALL show a permission-denied state with a path to recover permission on each platform.

### Requirement 8: Health synchronisation engine

**User Story:** As a native app user, I want reliable health synchronisation so that my device data appears without duplicates or drift.

The Health Sync Engine shall synchronise native health-store data with correct precedence, deduplication and consent handling.

#### Acceptance Criteria

8.1 THE Health Sync Engine SHALL refresh automatically while the app is visible (interval ≥ 30s), on return to the app, and after explicit permission grant, and SHALL NOT run while hidden or disconnected.

8.2 WHEN both a native reading and a manual entry exist for the same metric and day, THEN the engine SHALL apply source precedence (native over manual) and label the surviving source.

8.3 WHEN a duplicate sample is returned by the health store, THEN the engine SHALL deduplicate by metric, source and time window.

8.4 WHEN the user disconnects or revokes health permissions, THEN the engine SHALL stop syncing, clear imported snapshots, and show the disconnected state without deleting manual data.

8.5 THE engine SHALL handle midnight rollover and time-zone correctness using Asia/Kolkata day boundaries for display and UTC timestamps for storage.

8.6 WHEN a sync attempt fails, THEN the engine SHALL retry with bounded backoff, queue the intent, and report the failure honestly.

8.7 THE engine SHALL NOT transmit health readings to any marketing analytics system.

### Requirement 9: Health data connections

**User Story:** As a wearable owner, I want authorised health connections and free import alternatives so that my data reaches the app.

The Web App and Native Apps shall connect to authorised operating-system health stores and offer free import alternatives.

#### Acceptance Criteria

9.1 WHEN running in the iOS Native App, THEN the app SHALL request read-only HealthKit authorisation for steps, distance and active energy, and display verified readings with a verification path against the Apple Health app.

9.2 WHEN running in the Android Native App, THEN the app SHALL integrate Health Connect with installation detection, permission rationale, native settings navigation and Android-version compatibility handling.

9.3 WHEN HealthKit/Health Connect is unavailable (web, preview builds), THEN the app SHALL offer Apple Health XML export import with local parsing, unit conversion and duplicate detection, and SHALL NOT upload the file to a server.

9.4 WHEN a wearable provider (Fitbit, Garmin, Samsung Health, Oura, WHOOP, Google fitness) requires unavailable credentials or commercial agreements, THEN the system SHALL record the provider in the External Dependency Register and SHALL NOT display it as connected.

9.5 WHEN Core Motion is available on an eligible free personal-signing iOS build, THEN the app SHALL use it for step and distance readings at zero cost.

### Requirement 10: Health analytics

**User Story:** As a member, I want trends, calendar and export so that I can review my progress over time.

The Web App shall provide trend analytics and export over recorded health data.

#### Acceptance Criteria

10.1 THE Web App SHALL provide daily, weekly, monthly and custom date-range views with goal progress, an activity calendar, personal bests and consistency metrics.

10.2 WHEN correlating metrics (for example sleep and activity), THEN the Web App SHALL present them as non-causal observations only.

10.3 THE Web App SHALL provide health data export in a machine-readable format (JSON and CSV) and data-source filtering.

10.4 THE analytics SHALL visualise missing data as gaps, not zeros, with accessible chart alternatives for screen readers.

### Requirement 11: Personalised assistant and reminders

**User Story:** As a member, I want one context-aware assistant so that I get useful, explainable recommendations and reminders.

The Web App shall provide a single deterministic assistant with context-aware recommendations and reminders.

#### Acceptance Criteria

11.1 THE Web App SHALL provide exactly one assistant entry point producing personalised daily and weekly plans from available user state using local deterministic logic, with no paid inference dependency.

11.2 THE assistant SHALL support one-tap execution of supported actions and SHALL explain why each recommendation was made.

11.3 WHEN a user dismisses, snoozes or modifies a suggestion, THEN the Web App SHALL honour the change for that and future occurrences accordingly.

11.4 THE assistant SHALL schedule movement, stand, hydration, blood-pressure-logging, medication, sleep, appointment, checkup, family-care, race-preparation, yoga-class and nutrition reminders using local notifications, and SHALL distinguish scheduled reminders from sensor-detected inactivity.

11.5 THE assistant SHALL NOT produce diagnoses or treatment recommendations, and SHALL route clinical questions to appropriate provider handoffs.

11.6 WHEN the AI-assisted path is unavailable at zero cost, THEN the assistant SHALL operate fully on deterministic rules and state this honestly.

### Requirement 12: Yoga service integration

**User Story:** As a yoga participant, I want accurate programmes and honest attendance so that my practice record is genuine.

The Web App shall present the official yoga programme catalogue with honest attendance boundaries.

#### Acceptance Criteria

12.1 THE Web App SHALL display the five Official Source yoga programmes with accurate instructor names, imagery and programme details, and instructor-specific discovery.

12.2 WHEN a user wants to enrol, join a live class or attend a session, THEN the Web App SHALL hand off to the authorised programme provider and SHALL NOT record attendance, streaks or completion without a provider integration.

12.3 WHEN a provider integration is unavailable, THEN the Web App SHALL offer self-reported practice tracking (session, duration, date) clearly labelled as self-reported, plus free guided-session content the user can complete in-app with real completion history.

12.4 THE Web App SHALL preserve any existing practice history across membership states.

12.5 WHEN membership is expired or absent, THEN the Web App SHALL show access rules honestly without locking already-completed history.

### Requirement 13: Yoga content library and journeys

**User Story:** As a yoga member, I want a searchable library and guided journeys so that I can find and complete the right session.

The Web App shall provide a searchable content library and guided wellbeing journeys for in-app content.

#### Acceptance Criteria

13.1 THE library SHALL support search by session, instructor and health concern (English and Hindi terms), with duration, difficulty, programme, free/premium and equipment filters, relevant sorting and a useful no-results state.

13.2 WHEN authorised video content exists, THEN playback SHALL track continue-watching, watch progress, completion history, post-session check-in and saved sessions; IF no authorised video content exists, THEN the library SHALL contain the guided in-app sessions and flows actually implemented, and SHALL NOT list placeholder videos.

13.3 THE journeys SHALL include Back and Neck Reset, Stress and Sleep Reset, Beginner Yoga Start, Race-ready Mobility and Core and Balance with daily progression, catch-up days, completion history and next-journey recommendations.

13.4 WHEN a user completes a journey day, THEN the Web App SHALL record completion once (idempotent) and update the hub's next best action.

### Requirement 14: Hydration system

**User Story:** As a user, I want a complete hydration system so that I can log and improve my daily intake safely.

The Web App shall provide a complete hydration journey with safe reminders.

#### Acceptance Criteria

14.1 THE Web App SHALL provide instant glass logging (250ml), undo, custom serving sizes, timestamped history and editable daily goal.

14.2 WHEN wake-up time, bedtime or reminder windows are set, THEN reminders SHALL fire only within the window, respect quiet hours, fixed intervals or recorded-intake heuristics, and pause during tracked activities.

14.3 THE Web App SHALL render daily and weekly hydration trends and goal achievement, and SHALL NOT generate unsafe fluid recommendations; WHEN a clinician-advised fluid restriction is recorded, THEN reminders SHALL respect it.

14.4 WHEN notification permission is denied, THEN the Web App SHALL show the in-app reminder state and the path to enable notifications.

### Requirement 15: Marathon ecosystem: discovery and registration

**User Story:** As a runner, I want accurate race discovery and honest registration so that I can plan genuine participation.

The Web App shall provide race discovery from Official Sources and honest registration boundaries.

#### Acceptance Criteria

15.1 THE race section SHALL list upcoming and past editions with city, date, categories, eligibility and source links matching the Official Source catalogue, and an accurate countdown to the next race.

15.2 WHEN race pricing, early-bird dates or availability are not verified, THEN the Web App SHALL link to the official page for current details instead of displaying unverified prices.

15.3 WHEN a user wants to register, THEN the Web App SHALL hand off to the official organiser registration page, preserving the selected event, and SHALL NOT generate a confirmation or bib number without genuine organiser confirmation.

15.4 THE Web App SHALL allow a user to self-track their own training for a chosen race and countdown, clearly labelled as personal tracking, distinct from official registration.

15.5 WHEN official registration data is later verified through an authorised integration, THEN the registered-runner hub (bib, wallet passes, waves, official results) SHALL activate; UNTIL then the Web App SHALL record the dependency and show only self-tracked preparation.

### Requirement 16: GPS run and walk tracker

**User Story:** As a runner, I want a full GPS tracker so that my walks and runs are recorded accurately.

The GPS Tracker shall provide a complete foreground recording experience.

#### Acceptance Criteria

16.1 THE GPS Tracker SHALL provide run and walk modes with location permission handling, GPS-acquisition state, accuracy indicator, live distance, elapsed time, average pace, current pace, last-kilometre pace and kilometre splits.

16.2 THE GPS Tracker SHALL record the route with explicit consent, visualise it, capture elevation where reliable, support pause/resume, finish and discard confirmations, and survive session interruption with recovery.

16.3 WHEN the user leaves the app or locks the screen, THEN foreground tracking SHALL pause honestly (or continue natively where the platform supports background tracking and the user conserved consent), and the UI SHALL state which mode is active.

16.4 THE GPS Tracker SHALL filter duplicate points and unrealistic jumps (> 12 m/s implied speed), reject low-accuracy fixes, and record offline with later persistence.

16.5 WHEN an activity is finished, THEN the tracker SHALL save the session (date, distance, duration, splits, route when consented) to run history and SHALL enable export, sharing with consent and deletion.

16.6 THE tracker SHALL be battery-efficient and SHALL NOT write coordinates without consent.

### Requirement 17: Training plans

**User Story:** As a race participant, I want an adaptive training plan so that I can prepare safely for my target distance.

The Web App shall generate adaptive training plans from walking to half-marathon.

#### Acceptance Criteria

17.1 THE Web App SHALL generate plans for beginner walking, 3K, 5K, 10K and half-marathon from the user's starting fitness, target date and weekly availability, with easy runs, tempo runs, long runs, recovery days, yoga-for-runners and strength/mobility days, safe progression and tapering.

17.2 WHEN a workout is missed, THEN the plan SHALL offer rescheduling and progressive adjustment; WHEN the user adjusts the plan, THEN adjustments apply safely without unsafe jumps.

17.3 WHEN a GPS workout is completed, THEN the plan SHALL link completion to the scheduled workout.

17.4 THE plan view SHALL show the race countdown, weekly volume and post-race recovery guidance.

### Requirement 18: Challenges, achievements and leaderboards

**User Story:** As a member, I want challenges, achievements and leaderboards so that my consistency is recognised fairly.

The Web App shall provide locally computed challenges, non-monetary rewards and opt-in leaderboards.

#### Acceptance Criteria

18.1 THE Web App SHALL offer daily movement, weekly steps, running distance, yoga consistency, hydration and combined challenges with genuine progress calculation from real user activity, joining/leaving, eligibility rules and completion status.

18.2 THE Web App SHALL compute points, badges, milestones and Bronze/Silver/Gold/Platinum tiers locally with duplicate prevention, reward history and an expiry-aware wallet for non-monetary rewards.

18.3 WHEN a commercial reward or redemption requires an authorised fulfilment partner, THEN the system SHALL record the blocker and offer only non-monetary achievements.

18.4 THE leaderboards SHALL rank only opted-in users on genuine streaks, classes attended (where attendance is genuine) and running achievements, with privacy opt-in, profile hiding, honest empty and failure states, and no fabricated participants.

18.5 WHEN referral attribution requires fulfilment infrastructure, THEN the referral feature SHALL remain a share link without reward claims until verified.

### Requirement 19: Parwah family healthcare integration

**User Story:** As a family caregiver, I want Parwah integration so that I can coordinate family health care responsibly.

The Web App shall integrate the remote Parwah product as an External Provider.

#### Acceptance Criteria

19.1 THE Web App SHALL present Parwah family care with accurate branding and a clear Provider Handoff to https://parwah-hq.anchit-tandon.com/.

19.2 WHEN a user follows the Parwah handoff, THEN no sensitive health data SHALL be transmitted until an authorised API with purpose validation and consent exists; the External Dependency Register SHALL record the missing integration.

19.3 WHEN a Parwah authorised API becomes available, THEN shared appointments, tasks, family calendar, caregiver roles, consent and revocation SHALL activate; UNTIL then the Web App SHALL offer only local family-reminder features that do not expose health data.

19.4 THE Web App SHALL preserve the Parwah product identity (name, brand) distinct from Times Health+.

### Requirement 20: LoosenUp mental wellbeing integration

**User Story:** As a stressed user, I want LoosenUp calm tools and mood tracking so that I can manage everyday stress privately.

The Web App shall integrate the remote LoosenUp product as an External Provider and in-app calm tools.

#### Acceptance Criteria

20.1 THE Web App SHALL present LoosenUp with accurate branding, a Provider Handoff, and in-app guided breathing, relaxation exercises and calm games where implemented.

20.2 THE Web App SHALL provide private mood check-ins with history, stress/sleep routines, private journaling with privacy controls and daily wellbeing reminders.

20.3 THE Web App SHALL display crisis-support pathways with verified sources, and SHALL NOT present wellbeing exercises as diagnosis or treatment.

20.4 WHEN family or caregiver wellbeing features require cross-product data, THEN they SHALL remain handoffs and SHALL NOT fabricate shared state.

### Requirement 21: Nutrition

**User Story:** As a member, I want nutrition logging and meal planning so that I can understand and improve my diet.

The Web App shall provide an individual nutrition system using a free or licensed Indian meal data source.

#### Acceptance Criteria

21.1 WHEN a reliable licensed Indian food database is available at zero cost, THEN the Web App SHALL provide food search with serving sizes, calories, protein, carbohydrates, fats and fibre, meal categories, favourites, recipes and daily logging; IF no licensed source is available, THEN the Web App SHALL use a clearly-labelled local estimate table or record the blocker, and SHALL NOT present estimates as clinical values.

21.2 THE Web App SHALL provide meal planning, household/grocery lists, regional cuisine selection, dietary preferences and allergy information, nutrition trends and hydration integration.

21.3 THE nutrition system SHALL integrate safe goal setting with appropriate labelling and race-nutrition guidance.

21.4 WHEN a dietitian consultation is requested, THEN the Web App SHALL submit a callback request to the authorised provider and confirm only after an accepted submission, with consultation history for existing diet members.

### Requirement 22: TH+ Play and sports

**User Story:** As a sport player, I want venue and group planning so that I can organise real games with friends.

The Web App shall provide sports planning with honest venue-booking boundaries.

#### Acceptance Criteria

22.1 THE Web App SHALL provide sport discovery, verified partner/venue discovery, city filtering for published venue directories, a local game planner, session scheduling, estimated cost splitting and user-initiated group invitation sharing.

22.2 WHEN a booking requires real venue availability, pricing or payment, THEN the Web App SHALL hand off to the provider and SHALL NOT fabricate venues, slots, prices, payment or successful bookings. A saved game plan or shared invitation SHALL NOT be represented as a confirmed reservation.

22.3 THE Web App SHALL track fitness activity for scheduled sessions only when the user records or an authorised device/provider supplies the activity, and calculate shared costs as estimates.

22.4 THE Web App SHALL provide clearly distinguished booking handoffs for Hudle and Huddle Arena, including provider-specific links/contact details and the exact booking boundary.

22.5 WHEN a provider API, commercial agreement or booking credentials are unavailable, THEN the External Dependency Register SHALL record the blocker; the product SHALL continue to support planning and provider handoff without simulating checkout or booking confirmation.

### Requirement 23: Memberships, entitlements and payments

**User Story:** As a subscriber, I want clear membership entitlements and honest payment boundaries so that I know exactly what I get.

The Web App shall implement entitlement rules with honest payment boundaries.

#### Acceptance Criteria

23.1 THE Web App SHALL define the free tier and proposed membership concepts (Yoga, monthly/quarterly/annual, Individual Prime, Family Prime, Corporate) with accurate entitlement rules and clear proposed-status labelling.

23.2 WHEN an active membership or voucher is verified through an authorised integration, THEN entitlements SHALL activate; UNTIL then no feature SHALL be gated behind a simulated paid tier.

23.3 WHEN a purchase, coupon, voucher or partner benefit requires authorised payment infrastructure, THEN the system SHALL present a provider handoff, record the blocker, and SHALL NOT simulate payments or entitlement activation from client-side flags.

23.4 THE Web App SHALL support membership state display (active, expiring, expired, cancelled with preserved history) and renewal reminders.

### Requirement 24: Profile, settings and notifications

**User Story:** As a member, I want complete profile, settings and notifications so that I control my experience.

The Web App shall provide a complete profile, settings and notification centre.

#### Acceptance Criteria

24.1 THE profile SHALL expose personal details, goals, preferences, my products, memberships, self-tracked races, achievements, linked devices, health and family permissions, invoices (where genuine), privacy settings, data export, account deletion and support.

24.2 THE settings SHALL include language, units, notification preferences, autoplay and Wi-Fi-only playback, accessibility, reduced motion, theme, sync settings, version information, terms and privacy policy.

24.3 THE notification centre SHALL provide a unified inbox with read/unread states, mark-all-read, contextual deep links, quiet hours, frequency control, consent, snooze, dismissal and native delivery with duplicate prevention.

24.4 WHEN notifications are unsupported on the platform, THEN the Web App SHALL degrade to in-app reminders without a broken state.

### Requirement 25: Native applications and installation

**User Story:** As a mobile user, I want installable native apps with honest documentation so that I can install and trust the right build.

The Native Apps shall be built, signed where eligible, and honestly documented.

#### Acceptance Criteria

25.1 THE Android Native App SHALL build a stable-signed APK with correct name, launcher icon and splash screen, with documented checksum, installation instructions, Health Connect integration, native notifications, GPS and permission recovery.

25.2 THE iOS build SHALL use the existing Capacitor wrapper with correct bundle identifier, name, icons and profile; IF paid signing or provisioning is unavailable, THEN the exact blocker SHALL be recorded and the Web Clip / free personal-signing path documented without misrepresenting a Web Clip as a native app.

25.3 THE installation page SHALL offer one entry point per platform, verify file availability and MIME types before showing download actions, explain native versus web capabilities and signing limitations, and contain no broken links or duplicate installation options.

25.4 WHEN running natively, THE apps SHALL support Core Motion (iOS free builds), HealthKit, Health Connect, native notifications, GPS, offline shell and permission recovery, verified on physical devices where available, with emulated-fixture evidence clearly separated from physical-device evidence.

25.5 THE acquisition promotion system SHALL remain governed by `acquisitionPolicy.ts` with an empty manifest until a Verified Release exists.

### Requirement 26: Backend, data store and security

**User Story:** As a privacy-conscious member, I want a secure backend so that my data is stored and accessed safely.

The system shall provide an authenticated, user-scoped data store and hardened API surface.

#### Acceptance Criteria

26.1 THE Data Store SHALL persist account-scoped health entries, activities, plans, preferences, consents and logs in authenticated private storage (Supabase) with user-scoped access and tenant isolation, and SHALL NOT place health data in public URLs or unauthenticated blobs.

26.2 THE backend SHALL validate input at every boundary, use idempotent writes for sync and registrations, keep audit logs for consent changes and deletions, and support backup, restoration, retention, export and deletion.

26.3 THE backend SHALL implement CSRF protection (origin checks), XSS and injection prevention, secrets in environment variables only, rate limiting, dependency vulnerability review, and no private signing keys in the repository.

26.4 WHEN the assistant consumes any model output or external content, THEN the system SHALL treat it as untrusted input to prevent prompt injection, and the native bridge SHALL expose only explicitly allow-listed capabilities.

26.5 WHEN legacy public blob data from the previous storage exists, THEN migration to private storage, public-URL revocation and backup audit SHALL be completed and verified before any sensitive feature activates.

### Requirement 27: Offline and performance

**User Story:** As a commuting user, I want an offline-capable, fast app so that it works on slow networks and in dead zones.

The Web App and Native Apps shall degrade gracefully offline and meet performance budgets.

#### Acceptance Criteria

27.1 THE Web App SHALL provide an offline shell with cached UI, saved educational content, offline workout and hydration history, pending-sync state and reconnection recovery.

27.2 THE offline cache SHALL version itself, invalidate on update, and protect private content from shared caches.

27.3 THE Web App SHALL lazy-load media, keep images optimised, remove unused dependencies, avoid layout shifts, and load within reasonable budgets on slow networks (CI-measured).

27.4 THE Native Apps SHALL keep battery consumption of tracking and sync bounded, and the Web App SHALL NOT hold animation loops for off-screen elements.

### Requirement 28: Analytics, administration and CI

**User Story:** As a product owner, I want privacy-preserving analytics, admin tools and strict CI so that quality is measured and enforced.

The system shall include privacy-preserving analytics, an admin surface and full CI coverage.

#### Acceptance Criteria

28.1 THE analytics SHALL capture onboarding funnel, activation, health-connection funnel, daily meaningful activity, yoga participation, workout and journey completion, retention and feature adoption with error and performance monitoring, and SHALL NEVER include raw health readings.

28.2 THE admin surface SHALL provide role-based access with content, programme, race-information, challenge and support management, audit logs and access restrictions.

28.3 THE CI pipeline SHALL run build, typecheck, unit, integration, API, authentication, permission, synchronisation, GPS-accuracy, metric-calculation, duplicate-prevention, midnight-rollover, time-zone, permission-revocation, offline, layout, accessibility, visual-regression and end-to-end journey tests, and native build pipelines, and SHALL never weaken a legitimate failing test.

28.4 WHEN a test fails, THEN CI SHALL fail the build; no test may be skipped to pass.

### Requirement 29: Deployment and production verification

**User Story:** As the site owner, I want verified production deployment so that users always get the tested release.

The system shall deploy the verified commit and be independently production-tested.

#### Acceptance Criteria

29.1 WHEN a verified commit is deployed, THEN production SHALL serve that exact commit on the custom domain with HTTPS, correct Worker routing and no unauthorised login gating on public routes.

29.2 THE alternate Pages domain SHALL redirect correctly to the canonical domain preserving path and query parameters, without loops.

29.3 THE production verification SHALL confirm every public route, authentication, installation downloads, health-connection behaviour, no broken images or CTAs, no unexpected redirects and responsive layouts, with captured screenshots as evidence.

29.4 WHEN a deployment fails verification, THEN rollback SHALL restore the previously verified release.

### Requirement 30: External dependency register and honest completion

**User Story:** As the project lead, I want a traceability register with exact blockers so that every completion claim is honest.

The system shall maintain a traceability register with exact blockers and safe alternatives.

#### Acceptance Criteria

30.1 THE project SHALL maintain an atomic requirements traceability matrix mapping every requirement to implementation file, test file, deployment evidence and one status from: Not implemented, Partially implemented, Implemented but unverified, Implemented and verified, or Blocked by external dependency.

30.2 WHEN a dependency blocks genuine functionality, THEN the register SHALL record the exact missing requirement, the authorised party responsible, the available safe alternative and the evidence date.

30.3 THE system SHALL NOT mark an integration complete merely because its interface exists; completion requires the Definition of Done (implemented, journey works, data genuine, security correct, states handled, tests passing, deployed, production-verified).

30.4 THE project SHALL document actual expenditure (target ₹0 additional) and quality assessment with measurable evidence for every completion claim.
