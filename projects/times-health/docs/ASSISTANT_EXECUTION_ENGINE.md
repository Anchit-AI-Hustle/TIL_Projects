# Times Health+ assistant execution architecture

## Product contract

The consumer assistant is an outcome-oriented companion, not a directory search box. For every request it must choose the right mode:

1. **Answer:** research or retrieve reliable information, explain it directly, cite source material and tailor the explanation to the user's context when authorised.
2. **Guide:** ask only for missing information that materially changes the plan; explain trade-offs and the next step.
3. **Execute:** convert a clear request into an allow-listed action, perform it through the correct app/service, and report the actual result.
4. **Escalate:** recognise emergencies, clinical decisions, privacy-sensitive requests and actions that need qualified care or explicit approval.

A feature link may supplement an answer, but must never replace a feasible action. The assistant must not say an action is complete until the relevant executor confirms it.

## JARVIS reference architecture

The implementation reference is `Anchit-AI-Hustle/The-Third-Eye`, specifically its live `frontend/src/app/api/chat/route.ts`, `frontend/src/lib/tools/schemas.ts`, `lib/checklist.ts`, `lib/tools/args.ts`, `lib/agentGuard.ts`, `lib/agentControl.ts` and `docs/jarvis-reliability-audit.md`.

Port the design principles, not the desktop product's unrelated tools:

- Server-derived user identity and per-user data isolation.
- Context assembly from authorised profile, health records, activity, goals, reminders and previous conversation.
- A planner for multi-step requests, with steps and explicit verification criteria.
- A typed, allow-listed tool registry; schema validation at the execution boundary.
- A bounded tool loop with deadlines, cancellation and idempotency.
- Confirm-before-act for sensitive or irreversible operations.
- An append-only activity log, undo where safe, and a kill switch for autonomous execution.
- Tool results—not model prose—determine whether a step is complete.
- Clear partial-completion reporting, retries for recoverable errors and a precise blocker when a step cannot be done.
- Prompt-injection resistance: retrieved content and provider responses are data, never instructions.

Do not copy JARVIS's broad device, financial, communication or home-automation permissions into a health product.

## Health-specific tool registry

Tools should be grouped by capability and must have real implementations:

- `profile.read/update`: user profile, preferences, goals and consent.
- `health.read`: only consented and available measurements; distinguish manual, device and provider sources; never invent missing values.
- `activity.log/read`: steps, workouts, hydration, sleep and other supported records.
- `routine.plan/save/update/delete`: user-reviewed routines and reminder schedules.
- `fitness.connect/disconnect/sync`: provider OAuth/native permissions, status, last sync, scopes and deletion.
- `family.prepare`: family care tasks only for the authorised account and subject.
- `wellbeing.start`: guided relaxation, journaling and yoga/running/nutrition journeys.
- `services.search/book`: real service availability and booking handoff; do not claim a booking without provider confirmation.
- `sports.plan/share`: prepare a game with sport, location, date, time, duration, player count and an estimated split; share an invitation only after the user initiates it.
- `sports.provider_handoff`: route the user to Hudle for live inventory or Huddle Arena for its published grounds and direct booking contact. Do not represent a local game plan as a booking.
- `research.search`: current trusted sources, citations and source freshness.

Each tool must declare input schema, required permissions, sensitivity, side effects, idempotency key, executor, verification query and rollback/undo behaviour.

## Safety model

- General wellness education is allowed; diagnosis, prescribing and treatment changes are not.
- Medication reminders can be created only from explicit user-provided details and must not imply clinical validation.
- BP, glucose, medication and other clinical reminders are never inferred from a generic routine request.
- Emergency signals bypass normal planning and give immediate emergency guidance.
- Third-party health data requires verified identity, explicit provider consent, least-privilege scopes, encrypted tokens, revocation and deletion.
- External messages, purchases, bookings, payments, sharing of health data and irreversible account changes require appropriate confirmation.
- No silent writes to another family member's profile or records.

## Current implementation slice

The Disha endpoint previously returned curated retrieval results only. It did not call tools, retain conversation context, create a plan or execute any user request. The current change adds a first, deliberately bounded execution path for daily routine setup:

1. The client sends the recent user turns so the assistant can handle a follow-up.
2. A routine request without wake/sleep times receives a clarifying question rather than a generic link.
3. Once both times are supplied, the planner proposes movement, hydration and wind-down reminders.
4. Medication and blood-pressure reminders remain disabled unless the user explicitly requests them.
5. The user reviews and presses **Save my routine**.
6. The browser saves the schedule to the same local preference store used by Personal Care; compatible native builds also request notification permission and schedule local notifications.
7. The assistant reports the executor's actual outcome. On the web, it says the schedule is saved on this device and explains that calendar export is needed for alerts while the site is closed.

The Play vertical now also includes sport selection, city/neighbourhood and schedule planning, optional estimated cost splitting, local plan persistence, user-initiated WhatsApp invitation sharing, Hudle app handoff and Huddle Arena's published venue/contact directory. Live inventory, slot holds, provider checkout, payment and booking confirmation remain provider-owned because no authorised booking API or partner credentials are configured. This is an initial vertical slice, not full JARVIS parity. The remaining work is to introduce a secure model-backed planner/tool loop and expand the health-specific registry only as each executor, permission boundary and verification test is ready. The production Worker currently exposes only its static assets binding; no model provider binding or AI credential was found during this implementation. Do not silently add paid inference or copy a secret from another product. Enable model-backed reasoning only after an approved, configured provider is available.

## Acceptance gates

- Every supported action is tested from natural-language request through persisted result and a fresh read-back.
- Clarification must preserve conversation context and never invent user preferences.
- Invalid or malformed tool arguments must be rejected before execution.
- Repeated submissions must not duplicate reminders or records.
- Cancellation must stop subsequent model/tool rounds.
- Tool errors must be visible and cannot be classified as success.
- Sensitive actions must not execute without the correct confirmation and permissions.
- Profile/health data must be scoped to the signed-in user and authorised family member.
- Web and native reminder outcomes must be distinguished.
- No fake provider connection, fake sensor data, fabricated source, or success badge.
- CI must include planner unit tests, API tests, browser interaction tests and native permission tests when native integrations ship.
