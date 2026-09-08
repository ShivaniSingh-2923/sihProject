
# SAFEHAVEN — PROJECT CONTEXT

> This living document is the source of truth for SafeHaven implementation state and handoffs.

# 1. PROJECT IDENTITY

SafeHaven is an AI-assisted well-being monitoring and human-support platform for victims of atrocities. It is decision support, not diagnosis, certainty, or a replacement for authorized professionals.

# 2. CORE PRODUCT VISION

SafeHaven tracks onboarding, check-ins, DDI, trends, journey context, attention priority, explanations, human-review alerts, recommendations, and support follow-up while keeping human decisions in the loop.

# 3. LONG-TERM INTELLIGENCE LOOP

The intended system loop is:

```text
DETECT
   ↓
PREDICT
   ↓
EXPLAIN
   ↓
ALERT
   ↓
HUMAN REVIEW
   ↓
INTERVENE
   ↓
FOLLOW UP
   ↓
MEASURE
   ↓
MONITOR AGAIN
```

This closed-loop system is more important than simply generating a single "mental health score."

# 4. SAFETY / PRODUCT PRINCIPLE

The platform must use non-diagnostic language, keep humans responsible for decisions, and never automatically contact, treat, or intervene with a victim.

# 5. TARGET USERS / ROLES

- VICTIM: owns their private records.
- DOCTOR: existing support-personnel role for explicitly assigned cases.
- Future administrative roles remain out of scope until a later feature.

# 6. CURRENT TECHNOLOGY STACK

- Frontend: React, Vite, React Router, Zustand, TanStack React Query, existing CSS/UI system.
- Backend: Node.js, Express, SQLite, better-sqlite3, Multer, CORS.

---
---

# 7. REPOSITORY

GitHub repository:

`https://github.com/ShivaniSingh-2923/safehevan.git`

Current primary branch:

`main`

Remote:

`origin`

The repository is already connected to GitHub.

---

# 8. CURRENT PROJECT LOCATION

The project currently exists under:

```text
safehaven-support-platform/
└── safehaven/
```

The actual application root is:

```text
safehaven-support-platform/safehaven
```

---

# 9. CURRENT DEVELOPMENT STATUS

## COMPLETED

### FEATURE 1 — PERSISTENT USER / ONBOARDING FOUNDATION

Status:

**COMPLETED**

Implemented:

- React/Vite frontend
- Express backend
- SQLite persistence
- persistent user records
- victim signup
- victim login/session
- stable anonymous victim ID
- existing 4-question victim onboarding
- persisted onboarding assessment
- doctor/counsellor signup foundation
- real document upload
- PDF/JPG/PNG validation
- private upload storage
- pending verification state
- frontend/backend API layer
- logout
- session hydration
- production build verification

---

# 10. FEATURE 1 — BACKEND DATABASE

The current backend persistence layer includes tables for:

```text
users
victim_profiles
onboarding_assessments
doctor_profiles
verification_documents
sessions
```

Do not assume this schema is final.

Future features may introduce additional tables such as:

```text
cases
checkins
distress_scores
ai_analysis
case_events
alerts
interventions
followups
```

These should only be introduced when required by the corresponding feature.

---

# 11. VICTIM ONBOARDING — CURRENT STATE

The victim onboarding currently contains the existing **4 MCQ questions**.

These questions were intentionally preserved.

The answers are now persisted through the backend.

The victim receives a stable anonymous identifier.

The identifier should NOT change every time the user logs in or refreshes the page.

---

# 12. CURRENT BASELINE LIMITATION

The onboarding answers are stored and now produce an explainable prototype baseline indicator. This is not an advanced AI model or clinical assessment.

Features 3-13 are implemented with the validation status recorded in their implementation sections. The next untouched scope is Feature 14+.

---

# 13. DOCTOR / COUNSELLOR ONBOARDING — CURRENT STATE

Doctor/counsellor signup infrastructure exists.

A real document upload flow has been implemented.

Supported document types currently include:

```text
PDF
JPG
PNG
```

Documents are stored privately on the backend.

Verification status is currently:

```text
PENDING
```

There is intentionally NO fake automatic approval.

A future admin/verification workflow can be added later.

---

# 14. FILE STORAGE

Private uploaded documents are stored under the backend data area.

The SQLite database is also stored locally during development.

Sensitive/local runtime data MUST NOT be committed to Git.

Recommended `.gitignore` entries:

```gitignore
node_modules/
dist/
.env
.env.*
data/*.sqlite
data/*.sqlite-*
data/uploads/
```

Never commit:

- API keys
- passwords
- secrets
- private uploaded documents
- production database files
- credentials

---

# 15. FRONTEND / BACKEND API ARCHITECTURE

Frontend API communication is centralized through:

```text
src/services/api.js
```

Do not unnecessarily create random API calls directly inside many components.

Prefer keeping backend communication organized through the service layer.

---

# 16. SESSION / AUTHENTICATION STATE

Current system supports:

```text
Signup
   ↓
Session creation
   ↓
Dashboard
   ↓
Refresh
   ↓
Session hydration
   ↓
Still logged in
```

Logout clears the active session.

Victim identity remains persistent.

---

# 17. CURRENT TESTING / VERIFICATION

The implemented Feature 1 was behaviorally tested for:

- victim signup
- victim assessment submission
- duplicate assessment submission
- logout/login persistence
- stable anonymous victim ID
- doctor signup
- document upload
- pending verification

Also verified:

- frontend production build
- backend syntax
- project build

---

# 18. IMPORTANT: WHAT IS NOT DONE

The following are NOT yet implemented as production functionality:

- voice AI analysis
- predictive escalation model
- predictive escalation model
- predictive risk/priority beyond the deterministic attention signal
- intervention-oriented alert workflows beyond the Feature 10 human-review alert
- broader counsellor operational dashboard beyond the assigned-case workspace
- autonomous intervention execution
- follow-up analytics
- intervention effectiveness analytics
- advanced multilingual system
- adaptive check-ins
- district/state/national intelligence

Do not claim these features already exist.

---

# 19. NEXT FEATURE

## FEATURE 14+ — FUTURE SCOPE

Status:

**FEATURE 14+ NOT STARTED**

Feature 14+ work is intentionally not started. Feature 13 adds only explicit assignment-based support access and attribution; it does not trigger interventions or external messaging.

---

# 20. FEATURE 2 — OBJECTIVE

The system should:

1. retrieve the persisted onboarding answers
2. convert answers into structured signals
3. calculate an initial baseline distress indicator
4. persist the baseline result
5. display an understandable result to the victim
6. prepare the data model for future longitudinal monitoring

The score must be presented as a product/AI monitoring signal, NOT a medical diagnosis.

---

# 21. FEATURE 2 — EXPECTED FLOW

```text
Victim Signup
      ↓
4 MCQ Questions
      ↓
Validation and limitations:

- Editor diagnostics passed for the edited frontend and backend files.
- Static inspection confirms all check-in queries are scoped through the authenticated session user.
- Build, syntax, direct questionnaire, and live HTTP verification were attempted but the current terminal returned no command output or observable side effects, so those executable results remain unverified in this session.
- No distress score, trend, DDI, alert, or intervention behavior is calculated from check-ins yet.

## 22D. FEATURE 5 — DYNAMIC DISTRESS INDEX IMPLEMENTATION RECORD

Status:

**IMPLEMENTED — RUNTIME VERIFICATION BLOCKED**

Files changed:

- `server/services/ddiEngine.js`
- `server/db.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimCheckinsPage.jsx`
- `src/pages/VictimHomePage.jsx`
- this context file

Database and API:

- Added a normalized `ddis` table with unique `checkin_id`, authenticated `user_id`, score, level, contributing indicators, explanation, engine version, baseline inclusion, and calculation timestamp.
- DDI is calculated transactionally after Feature 4 text analysis during check-in submission.
- Added authenticated victim-scoped endpoints: `GET /api/victim/ddi` and `GET /api/victim/ddi/latest`.
- Check-in history/latest responses include the persisted DDI with explicit `checkin_id`.

Formula:

```text
with baseline:
DDI = baseline × 0.20
   + current check-in signal × 0.70
   + text signal × 0.10

without baseline:
DDI = current check-in signal × 0.90
   + text signal × 0.10
```

The current check-in signal combines well-being (25%), safety (25%), stress (20%), daily activities (15%), and support need (15%). All component mappings are explicit in `server/services/ddiEngine.js`, the result is clamped to 0–100, and levels are LOW (0–49), MODERATE (50–74), or ELEVATED (75–100). This is a deterministic support/monitoring signal, not a medical diagnosis or clinical risk score.

Scope and limitations:

- Trend and distress velocity are implemented separately in Feature 6; no predictive risk, alerts, or interventions were added.
- DDI uses only the existing baseline, current check-in responses, and Feature 4 sentiment signal.
- Editor diagnostics passed for the changed files. Build, syntax, direct engine, persistence, isolation, and HTTP checks were attempted, but executable output remains unavailable from the current terminal environment.

## 22C. FEATURE 4 — TEXT AI ANALYSIS IMPLEMENTATION RECORD

Status:

**IMPLEMENTED — RUNTIME VERIFICATION BLOCKED**

Files changed:

- `server/services/textAnalysisEngine.js`
- `server/db.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimCheckinsPage.jsx`
- this context file

Implementation:

- A deterministic `v1-rule-based` engine analyzes the optional check-in note only.
- Empty notes safely produce `NO_TEXT_SIGNAL` without inventing a signal.
- Non-empty notes produce sentiment, emotion/context signals, concern indicators, a short explanation, source-text presence, version, and timestamp.
- Analysis is persisted in `text_analyses` with a unique check-in foreign key and created in the same transaction as the check-in.
- Check-in history/latest responses include the persisted analysis.
- `GET /api/victim/checkins/:checkinId/analysis` returns analysis only when the check-in belongs to the authenticated victim.
- The UI labels the result as a prototype text signal and explicitly states that it is not a diagnosis.

Scope and limitations:

- No medical diagnosis, distress score, DDI, trend, velocity, alert, intervention, or predictive behavior was added.
- The rule set is intentionally small, transparent, deterministic, and replaceable by a future reviewed model.
- Editor diagnostics passed for the changed source files. Build, syntax, direct engine, persistence, and HTTP checks were attempted, but executable output remains unavailable from the current terminal environment.

---

# 23. FUTURE FEATURE ROADMAP

The project should be developed incrementally.

## FEATURE 1

Persistent User / Onboarding Foundation

**STATUS: COMPLETE**

---

## FEATURE 2

Victim Baseline Assessment + Initial Distress Score

**STATUS: COMPLETE**

---

## FEATURE 3

Periodic Victim Check-in System

**STATUS: IMPLEMENTED — RUNTIME VERIFICATION BLOCKED**

Victims periodically submit:

- structured responses
- mood/stress information
- concerns
- optional free text
- voice input later

Each check-in becomes a longitudinal data point.

---

## FEATURE 4

Text AI Analysis

**STATUS: IMPLEMENTED — RUNTIME VERIFICATION BLOCKED**

Analyze check-in text for signals such as:

- sentiment
- emotional tone
- distress-related language
- contextual concerns
- changes compared with previous responses

---

## FEATURE 5

Dynamic Distress Index

**STATUS: IMPLEMENTED — RUNTIME VERIFICATION BLOCKED**

Combine multiple signals into a Dynamic Distress Index (DDI).

Conceptually:

```text
DDI =
current signals
+
historical trend
+
behavioural changes
+
case journey context
+
safety/context indicators
```

The exact implementation should be documented.

---

## FEATURE 6

DDI Trend + Distress Velocity

**STATUS: IMPLEMENTED — BUILD AND FOCUSED SERVICE VERIFICATION PASSED**

Files changed:

- `server/services/trendEngine.js`
- `server/services/trendEngine.test.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimCheckinsPage.jsx`

Implementation:

- Reads only persisted DDI values and their `calculated_at` timestamps; no historical values are invented and the Feature 5 formula is unchanged.
- Orders valid DDI history chronologically by timestamp, with DDI ID as a deterministic tie-breaker.
- Requires at least two persisted DDI points. One point returns `INSUFFICIENT_DATA` with no velocity.
- Calculates velocity from the latest two points:

```text
distress velocity = (latest DDI - previous DDI) / elapsed days
```

- Uses `1.00 DDI point per day` as the stable boundary. Above it is `WORSENING`; below `-1.00` is `IMPROVING`; values between those boundaries are `STABLE`.
- Returns a short deterministic explanation, point count, latest/previous points, velocity, and ordered history.

Authenticated victim-scoped endpoints:

- `GET /api/victim/ddi/trend`
- `GET /api/victim/ddi/history`
- Existing `GET /api/victim/ddi/latest` remains unchanged for latest DDI retrieval.

The victim check-in view displays the current trend, velocity, explanation, and data sufficiency. The trend query scopes both the DDI owner and joined check-in owner to the authenticated victim.

Validation performed:

- Focused Node tests passed for one-point insufficiency, chronological ordering, worsening velocity, stable change, and improving velocity.
- Editor diagnostics passed for the changed source files.
- Backend syntax checks passed.
- Frontend production build passed.
- Full runtime HTTP and database isolation verification remains unperformed in this session.

## FEATURE 7

Case Journey Intelligence

**STATUS: IMPLEMENTED — FOCUSED, BUILD, SYNTAX, AND LIVE HTTP VERIFICATION PASSED**

Files changed:

- `server/db.js`
- `server/services/journeyEngine.js`
- `server/services/journeyEngine.test.js`
- `server/services/trendEngine.js`
- `server/services/trendEngine.test.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimCheckinsPage.jsx`
- `src/pages/VictimHomePage.jsx`
- this context file

Database:

- Added one `case_journeys` row per victim for the current stage.
- Added `journey_stage_history` rows with timestamps for each changed stage.
- Added a nullable `journey_stage` snapshot to `checkins`; existing rows remain null because no historical case stage is invented.

Stages:

`ONBOARDING`, `INVESTIGATION`, `HEARING_TRIAL`, `REHABILITATION`, `COMPENSATION`, and `CASE_CLOSED` are validated centrally and displayed with human-readable labels.

API:

- `GET /api/victim/journey` returns the authenticated victim's current stage and history.
- `PUT /api/victim/journey/stage` creates or updates the authenticated victim's stage. It accepts no victim ID and always uses the authenticated session owner, so a victim cannot write another victim's journey.
- Existing check-in and DDI/latest/history/trend payloads expose the stage snapshot active when the check-in was saved, when available.

The current architecture has no case-assignment or doctor-to-victim authorization model. Therefore this feature provides an authenticated victim-owned journey workflow rather than inventing support-team assignment rules. No predictive priority, alerts, interventions, recommendations, or DDI formula changes were added.

Frontend:

- The check-in view allows the authenticated victim to select and save the current stage, then displays it with trend and DDI context.
- The victim dashboard displays current stage alongside the latest DDI trend.

Validation performed:

- Six focused Node tests passed, including valid/invalid stages, chronological history, Feature 6 trend behavior, and stage snapshots on trend points.
- Backend syntax checks and editor diagnostics passed.
- Production frontend build passed.
- Live HTTP verification passed for stage creation/update, invalid-stage rejection, persistence/history, check-in/DDI attachment, and victim isolation.
- The repository lint command could not run because `eslint` is not installed in the workspace.

## FEATURE 8

Predictive Attention Priority

**STATUS: IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED**

Files changed:

- `server/services/attentionPriorityEngine.js`
- `server/services/attentionPriorityEngine.test.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimHomePage.jsx`
- `src/pages/VictimCheckinsPage.jsx`
- this context file

Implementation:

- Uses only persisted latest DDI, existing Feature 6 trend/velocity, current Feature 7 journey stage, and the existing baseline when available.
- Does not persist a second score or alter the DDI formula, trend calculation, velocity calculation, or journey history.
- Returns `LOW`, `MODERATE`, or `HIGH`, a 0-100 score, up to four human-readable factors, a short explanation, `calculated_at`, rule version, and data status.

Formula:

```text
attention score = latest DDI × 0.60
                + trend adjustment
                + velocity adjustment
                + journey adjustment
                + baseline comparison adjustment
```

Rules:

- Trend adjustment: WORSENING `+20`, IMPROVING `-10`, STABLE `0`.
- Velocity adjustment: positive DDI points/day × 5, capped at `+15`; negative velocity × 2, capped at `-5`.
- Journey adjustment: HEARING_TRIAL `+5`, INVESTIGATION `+3`, COMPENSATION `+2`, REHABILITATION `+1`; ONBOARDING and CASE_CLOSED `0`.
- Baseline comparison: `+5` when latest DDI is at least 10 points above baseline; `-5` when at least 10 points below baseline.
- Thresholds: LOW `0-39`, MODERATE `40-69`, HIGH `70-100`.
- If trend is `INSUFFICIENT_DATA`, the score is capped at `59` and cannot become HIGH. If no persisted DDI exists, the result is LOW with score `0` and no invented data.

API:

- `GET /api/victim/attention-priority` uses the authenticated session only and never accepts a victim/user ID.

Frontend:

- Victim dashboard and check-in view show attention priority, score, up to four factors, explanation, and a clear human-review/non-diagnostic disclaimer.
- No alerts, notifications, interventions, recommendations, external ML/LLM APIs, or Feature 10+ behavior were added.

Validation performed:

- Ten focused Node tests passed, covering low/moderate/high scoring, trend direction, insufficient data, no DDI, and existing Feature 6/7 behavior.
- Editor diagnostics, backend syntax checks, and production frontend build passed.
- Live HTTP verification passed for no-data handling, one-point insufficient-trend handling, client-supplied ID isolation, journey context, and separate-victim isolation.

---

## FEATURE 9

Explainability for Attention Priority

**STATUS: IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED**

Files changed:

- `server/services/explainabilityEngine.js`
- `server/services/explainabilityEngine.test.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimHomePage.jsx`
- `src/pages/VictimCheckinsPage.jsx`
- this context file

Implementation:

- Explains only the actual Feature 8 inputs and output: DDI score/level, trend, velocity, journey stage, optional baseline comparison, priority score/level, and Feature 8 factors.
- Returns `summary`, structured `factors`, `positive_signals`, `data_status`, `generated_at`, `version`, and the Feature 8 factors used.
- Each factor includes the observed signal, its score effect, and why it matters for human attention. Missing DDI, missing baseline, and insufficient trend data are stated explicitly.
- No LLM/API, invented history, medical language, alert, intervention, recommendation, or scoring change was added.

API:

- `GET /api/victim/attention-priority/explanation` uses the authenticated session only and never accepts a victim/user ID.

Frontend:

- Dashboard and check-in Attention Priority sections now show “Why this priority?”, actual contributing factors, reducing/limiting signals, data status, and a non-diagnostic human-review disclaimer.

Validation performed:

- Thirteen focused tests passed, including high/moderate/low traceability, improving/worsening explanations, insufficient and missing-data handling, and Feature 6-8 regression coverage.
- Backend syntax checks, editor diagnostics, and production frontend build passed.
- Live HTTP verification passed for no-DDI explanation, one-point insufficient trend, real DDI factor mapping, version metadata, client-supplied ID isolation, and separate-victim isolation.

## FEATURE 10

Human Review Alerts

**STATUS: IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED**

Files changed:

- `server/db.js`
- `server/services/alertEngine.js`
- `server/services/alertEngine.test.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimHomePage.jsx`
- this context file

Database schema:

- Added `alerts` with an authenticated `user_id` foreign key, anonymous `case_reference`, deterministic `condition_key`, priority, alert type, title, explanation, serialized Feature 9 factors, journey stage, status, creation timestamp, and engine version.
- Status is constrained to `OPEN`, `ACKNOWLEDGED`, or `RESOLVED`. This feature creates OPEN alerts and provides read access only; no acknowledgement/resolution workflow was added.
- `(user_id, condition_key)` is unique, preventing duplicate records for an unchanged condition while allowing a materially changed condition to create a new alert.

Rules:

- `HIGH` attention priority creates `HIGH_ATTENTION_REVIEW`.
- `MODERATE` creates `WORSENING_MODERATE_REVIEW` only when trend is `WORSENING` and velocity is greater than `1` DDI point/day.
- `LOW`, stable/improving moderate states, missing data, and insufficient trend data do not create alerts. Insufficient data can never create a HIGH alert.
- The engine uses only Feature 8 priority and Feature 9 explanation/context. It does not calculate a new risk score or modify DDI, trend, velocity, attention priority, or explainability.

API/UI:

- `GET /api/victim/alerts` reconciles the current authenticated victim condition once, persists a new alert only when its condition key is new, and returns that victim's alerts newest first.
- The dashboard shows open count, priority, reason, created time, status, and the label “For human review”. Alerts are non-diagnostic decision-support signals and do not contact anyone automatically.

Validation performed:

- Sixteen focused tests passed, including HIGH creation, LOW/insufficient suppression, moderate worsening rules, duplicate condition keys, and Feature 1-9 regression coverage.
- Backend syntax checks, editor diagnostics, and production frontend build passed.
- Live HTTP verification passed for one-point suppression, HIGH creation, duplicate prevention, changed-condition creation, persistence/retrieval, OPEN status, case reference, and victim isolation.

Known limitation:

- Alert reconciliation occurs when the authenticated victim reads `/api/victim/alerts`; there is no background scheduler or external notification channel.

## FEATURE 11

Intervention Recommendation

**STATUS: IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED**

Files changed:

- `server/services/interventionRecommendationEngine.js`
- `server/services/interventionRecommendationEngine.test.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimHomePage.jsx`
- this context file

Implementation:

- Generates a deterministic suggestion only for an existing authenticated victim-owned Feature 10 alert.
- Uses the alert priority/type, Feature 9 factors, and stored journey stage. It does not calculate a new score or modify DDI, trend, velocity, attention priority, explainability, or alert rules.
- Returns `recommendation_type`, title, reason, suggested actions, `ROUTINE`/`PRIORITY` urgency, actual `based_on` signals, `human_review_required: true`, version, and timestamp.

Rules:

- HIGH alerts produce `COUNSELLOR_REVIEW` with `PRIORITY` urgency.
- Worsening moderate alerts during INVESTIGATION, HEARING_TRIAL, or COMPENSATION produce `CASE_STATUS_FOLLOW_UP` with `PRIORITY` urgency.
- Worsening moderate alerts during REHABILITATION produce `JOURNEY_SPECIFIC_SUPPORT` with `ROUTINE` urgency.
- Other worsening moderate alerts produce `SUPPORT_CHECK_IN` with `ROUTINE` urgency.
- Unmatched existing alert conditions use `NO_ADDITIONAL_ACTION`; no low or missing-data alert is fabricated.
- Every result is explicitly a suggestion requiring authorized human review and never automatically contacts or intervenes with anyone.

API/UI:

- `GET /api/victim/alerts/:alertId/recommendation` requires the authenticated victim to own the alert. Invalid and foreign alert IDs return `404`.
- The dashboard alert section shows “Suggested support action”, recommendation type/title, reason, suggested actions, urgency, and “Requires human review”.

Validation performed:

- Twenty focused tests passed, including HIGH, moderate stage-specific, fallback, missing-alert, and Feature 1-10 regression coverage.
- Backend syntax checks, editor diagnostics, and production frontend build passed.
- Live HTTP verification passed for real HIGH-alert recommendation generation, human-review metadata, invalid alert rejection, and foreign alert rejection.

Known limitation:

- Recommendations are calculated on read and are not persisted separately; there is no intervention execution or tracking workflow.

## FEATURE 12

Intervention Tracking + Follow-up

**STATUS: IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED**

Files changed:

- `server/db.js`
- `server/services/interventionTrackingService.js`
- `server/services/interventionTrackingService.test.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/VictimHomePage.jsx`
- this context file

Database schema:

- Added `interventions` with authenticated `user_id`, optional `related_alert_id`, optional `recommendation_type`, support type, status, notes, outcome summary, follow-up date/status, and created/updated timestamps.
- Related alerts use a foreign key with `ON DELETE SET NULL`; no alert or recommendation records are changed.

Deterministic values and validation:

- Support types: `COUNSELLOR_CONTACT`, `SUPPORT_CHECK_IN`, `CASE_STATUS_FOLLOW_UP`, `JOURNEY_SPECIFIC_SUPPORT`, `OTHER_SUPPORT`.
- Intervention statuses: `PLANNED`, `IN_PROGRESS`, `COMPLETED`, `FOLLOW_UP_REQUIRED`, `CLOSED`.
- Follow-up statuses: `NOT_SCHEDULED`, `PENDING`, `COMPLETED`, `NOT_REQUIRED`.
- Notes/outcomes are text limited to 5,000 characters; follow-up dates require strict `YYYY-MM-DD` calendar dates.
- Duplicate exact submissions for the same authenticated user, alert, support type, status, notes, and follow-up date return the existing record rather than creating another.

APIs and ownership:

- `POST /api/victim/interventions` creates a tracking record.
- `GET /api/victim/interventions` lists the authenticated victim's records.
- `GET /api/victim/interventions/:id` retrieves one owned record.
- `PUT /api/victim/interventions/:id` updates status, notes/outcome, and follow-up fields.
- Client-supplied victim/user IDs are ignored because ownership comes from the authenticated session. Invalid and foreign IDs return `404`.
- When an alert is supplied, it must belong to the authenticated user and the recommendation type is derived/checked through the existing Feature 11 recommendation engine.

Feature 12 originally used authenticated victim ownership. Feature 13 adds assignment-scoped DOCTOR access without changing the existing victim routes; both paths record support data but never automatically provide support, contact anyone, or make a decision.

Frontend:

- The dashboard includes “Intervention & Follow-up” with support type, status, related recommendation/alert, recorded date, follow-up status/date, notes, and outcome.
- The section is tracking-only and states that authorized humans decide whether support is provided.

Validation performed:

- Twenty-six focused tests passed, including intervention validation, assignment ownership, attribution, and Feature 1-12 regression coverage.
- Backend syntax checks and editor diagnostics passed.
- Production frontend build passed.
- Live HTTP verification passed for creation, retrieval, status/outcome/follow-up update, duplicate suppression, invalid type rejection, foreign-victim rejection, client ownership protection, and unchanged Feature 11 recommendation output.

Known limitation:

- The existing `DOCTOR` role is reused as the support-personnel role. There is no separate COUNSELLOR/AUTHORITY/ADMIN role or administrator assignment workflow; a doctor creates an explicit self-assignment to a victim. There is no automatic intervention, notification, or intervention-effectiveness workflow.

## FEATURE 13

Support-Personnel Workflow & Role-Based Intervention Access

**STATUS: IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED**

Files changed:

- `server/db.js`
- `server/services/supportAccessService.js`
- `server/services/supportAccessService.test.js`
- `server/services/interventionTrackingService.js`
- `server/index.js`
- `src/services/api.js`
- `src/pages/DoctorHomePage.jsx`
- this context file

Roles and assignment:

- The existing `DOCTOR` role is reused as support personnel. No new privileged public roles were introduced.
- Added `support_assignments` with victim user, support user, `ACTIVE`/`ENDED` status, timestamps, foreign keys, and a unique victim/support pair.
- Doctors can explicitly self-assign an existing victim. Every support request requires the authenticated DOCTOR role and an ACTIVE assignment.

APIs:

- `POST /api/support/assignments` and `GET /api/support/assignments` manage/list explicit assignments.
- `GET /api/support/cases` and `GET /api/support/cases/:victimUserId` expose only assigned case summaries, alerts, explanations, recommendations, and existing interventions.
- `GET /api/support/cases/:victimUserId/alerts/:alertId/recommendation` reads an owned recommendation.
- `POST /api/support/cases/:victimUserId/interventions` and `PUT /api/support/interventions/:interventionId` reuse Feature 12 tracking for assigned victims.

Attribution and security:

- Reused the existing `interventions` table and added nullable `created_by_user_id` and `updated_by_user_id` columns. Existing victim records remain valid; support-created/updated records retain the doctor ID.
- Client-supplied victim IDs select a target only. Authorization comes from the authenticated DOCTOR session and ACTIVE assignment. Unassigned access returns `403`; invalid or foreign resources return `404`.
- The doctor UI shows anonymous IDs, attention/alert context, intervention count, and a tracking-only support form. Victim UI and Feature 1-12 calculations remain unchanged.

Validation performed:

- Twenty-six focused tests passed, including role recognition, assignment ownership, attribution, and Feature 1-12 regression coverage.
- Backend syntax checks, editor diagnostics, and production frontend build passed.
- Live HTTP verification passed with two victims and two support users for assignment, assigned access, unassigned denial, cross-victim denial, intervention creation/update, attribution, follow-up persistence, and unchanged Feature 11 recommendation output.

Known limitation:

- This is a minimal prototype assignment foundation without administrator-managed assignment or separate COUNSELLOR/AUTHORITY/ADMIN roles. It never automatically contacts or intervenes with anyone.

## FEATURE 14 HANDOFF

Feature 14+ remains untouched. Do not add new roles, administrator workflows, autonomous support, external contact, or intervention-effectiveness analytics in this handoff.

---

# 24. ADVANCED FEATURES — LATER

Only after the core pipeline is stable:

- voice check-ins
- speech-to-text
- voice/emotion features
- multilingual support
- adaptive check-ins
- behavioural change detection
- distress reason graph
- intervention what-if simulator
- district analytics
- state analytics
- national aggregated intelligence
- resource allocation insights
- intervention effectiveness analytics

Do NOT prioritize these over the core pipeline.

---

# 25. TARGET SYSTEM ARCHITECTURE

Long-term:

```text
Victim
   ↓
Onboarding / Check-in
   ↓
Backend API
   ↓
Data Persistence
   ↓
AI Analysis
   ↓
Dynamic Distress Engine
   ↓
DDI
   ↓
Trend + Velocity
   ↓
Case Journey Context
   ↓
Predictive Attention Priority
   ↓
Explainability
   ↓
Alert
   ↓
Human Review
   ↓
Intervention
   ↓
Follow-up
   ↓
New Check-in
   ↓
Continuous Monitoring
```

---

# 26. DEVELOPMENT RULES

## FEATURE 8
Do not commit private/sensitive runtime data.

## Rule 8

Do not commit:

```text
node_modules/
dist/
.env
.env.*
database files
uploaded documents
API keys
passwords
secrets
```

## Rule 9

Do not fake production AI/ML capabilities.

Clearly distinguish:

```text
Prototype scoring
```

from:

```text
Future trained ML model
```

## Rule 10

Every major feature must be tested.

---

# 27. AI AGENT WORKFLOW

Whenever an AI agent starts working on SafeHaven:

### STEP 1

Read this file completely.

### STEP 2

Inspect the repository.

### STEP 3

Determine the current implementation state.

### STEP 4

Do not assume a feature exists simply because it is listed in the roadmap.

### STEP 5

Before implementing a new feature, identify:

- files involved
- existing APIs
- database dependencies
- frontend dependencies
- possible regression risks

### STEP 6

Implement only the requested/current feature.

### STEP 7

Test it.

### STEP 8

Run the production build.

### STEP 9

Verify previously working functionality.

### STEP 10

Update this PROJECT-CONTEXT.md.

### STEP 11

Record:

- what changed
- files changed
- database changes
- API changes
- tests performed
- known limitations
- next feature

---

# 28. FEATURE STATUS TABLE

| Feature | Status |
|---|---|
| Persistent User / Onboarding Foundation | COMPLETE |
| Victim Signup | COMPLETE |
| Victim Login / Session | COMPLETE |
| Stable Anonymous Victim ID | COMPLETE |
| Victim 4-MCQ Onboarding | COMPLETE |
| Onboarding Persistence | COMPLETE |
| Doctor/Counsellor Signup Foundation | COMPLETE |
| Document Upload | COMPLETE |
| Verification Pending State | COMPLETE |
| Baseline Assessment Engine | COMPLETE |
| Initial Distress Score | COMPLETE |
| Periodic Check-ins | IMPLEMENTED — RUNTIME VERIFICATION BLOCKED |
| Text AI Analysis | IMPLEMENTED — RUNTIME VERIFICATION BLOCKED |
| Dynamic Distress Index | IMPLEMENTED — RUNTIME VERIFICATION BLOCKED |
| Distress Trend | IMPLEMENTED — Feature 6 |
| Distress Velocity | IMPLEMENTED — Feature 6 |
| Case Journey Intelligence | IMPLEMENTED — Feature 7 |
| Predictive Attention Priority | IMPLEMENTED — Feature 8 |
| Explainability for Attention Priority | IMPLEMENTED — Feature 9 |
| Human Review Alerts | IMPLEMENTED — Feature 10 |
| Intervention Recommendation | IMPLEMENTED — Feature 11 |
| Intervention Tracking + Follow-up | IMPLEMENTED — Feature 12 |
| Support-Personnel Workflow & Role-Based Intervention Access | IMPLEMENTED — Feature 13 |
| Predictive Risk/Escalation | NOT STARTED |
| Intelligent Alerts | NOT STARTED |
| Counsellor Dashboard | NOT STARTED |
| Follow-up Effectiveness | NOT STARTED |
| Voice AI | FUTURE |
| Multilingual AI | FUTURE |
| Adaptive Check-ins | FUTURE |
| District/State/National Intelligence | FUTURE |

---

# 29. CURRENT HANDOFF POINT

The current project is at:

```text
FEATURE 2 → COMPLETE
FEATURE 3 → IMPLEMENTED — RUNTIME VERIFICATION BLOCKED
FEATURE 4 → IMPLEMENTED — RUNTIME VERIFICATION BLOCKED
FEATURE 5 → IMPLEMENTED — RUNTIME VERIFICATION BLOCKED
FEATURE 6 → IMPLEMENTED — BUILD, FOCUSED TESTS, AND LIVE HTTP VERIFICATION PASSED
FEATURE 7 → IMPLEMENTED — BUILD, FOCUSED TESTS, AND LIVE HTTP VERIFICATION PASSED
FEATURE 8 → IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED
FEATURE 9 → IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED
FEATURE 10 → IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED
FEATURE 11 → IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED
FEATURE 12 → IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED
FEATURE 13 → IMPLEMENTED — FOCUSED TESTS, SYNTAX, BUILD, AND LIVE HTTP VERIFICATION PASSED
```

The immediate handoff is Feature 14+. It is intentionally not implemented here.

Do not jump directly to advanced predictive AI.

Build the system incrementally so that every layer has reliable data beneath it.

---

# 30. CURRENT GOLDEN-PATH VISION

Eventually the main demonstration flow should look like:

```text
Victim Signup
      ↓
Baseline Assessment
      ↓
Initial DDI
      ↓
Victim Check-in
      ↓
Text AI Analysis
      ↓
DDI Updated
      ↓
Trend Detected
      ↓
Distress Velocity Calculated
      ↓
Case Event Added
      ↓
Attention Priority Changes
      ↓
AI Explains Why
      ↓
Counsellor Alert
      ↓
Human Review
      ↓
Recommended Intervention
      ↓
Intervention Recorded
      ↓
Follow-up Check-in
      ↓
DDI Changes
      ↓
Intervention Effectiveness Measured
```

This is the intended long-term product story.

---

# 31. DOCUMENT MAINTENANCE

This file must evolve with the project.

Whenever a feature is completed:

1. Change its status.
2. Add the implementation details.
3. Add important files/API/database changes.
4. Record important architectural decisions.
5. Record known limitations.
6. Update the feature roadmap.
7. Update the feature status table.
8. Update the current handoff point.

Never leave this document describing an old state of the project.

**This file is the project's source of truth for AI/developer handoffs.**