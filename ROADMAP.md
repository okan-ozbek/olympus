# Olympus product roadmap

**Status:** First local prototype implemented · **Updated:** 4 December 2026

Olympus should open directly to your workouts. Tap one to start, work through the exercises in order, and see what you lifted last time beside each set. Finish with a comparison to last week. The profile turns supported lifts into a strength rank with an original emblem and a front/back muscle map. A connected AI client can create exercises, workouts, and training plans for the user to review and save.

## Milestones

| Phase | Deliverable | Ready when |
| --- | --- | --- |
| 0 · Define the first slice | Workout flow, rules, and technical decisions | The start-to-summary flow is agreed, data ownership is documented, and the prototype can proceed with an Olympus-authored catalog. |
| 1 · Local prototype | A complete workout on iOS and Android | A user can start, log, interrupt, resume, finish, and compare two weeks of seeded workouts without connectivity. |
| 2 · Private tracker beta | Workout editing, private accounts, sync, and data controls | Real accounts pass isolation, offline recovery, export, and deletion checks. The core workflow works on physical devices. |
| 3 · Strength profile and catalog | Rank emblems, anatomy map, and approved MuscleWiki integration | Each displayed rank has a published methodology, unsupported regions show their status, and provider access and usage rights are verified before enabling integration. |
| 4 · AI planning beta | Remote Olympus MCP for creating plans | Two selected clients can create drafts and a user can apply them in the app. Scope, replay, revocation, and isolation tests pass. |
| 5 · Release | Store-ready iOS and Android builds | Exit checks pass on the release build and the privacy, support, and incident-response workflows have named owners. |

Phase 1 is the first implementation target. Start benchmark research and provider review in Phase 0 because their findings affect later work. Run the catalog and profile workstreams independently once their prerequisites are ready. Keep beta date, public release date, and effort estimates open until the first slice and external dependencies are scoped.

## How to track the work

Items have stable IDs for pull requests and GitHub issues. Leave the checkbox open until the phase or item acceptance check is met. Use `Ready`, `In progress`, or `Blocked` beside an open item when work starts, and link its issue and blocker if applicable. Record product choices in the decision log below. Revisit the next milestone at the end of each implementation cycle.

**First implementation batch** · `UX-01`, `CORE-01`, `CORE-02`, and `CORE-03`, followed by `CORE-04` and `CORE-05` to complete the prototype. The other Phase 0 items can progress alongside the prototype.

## Product behavior

| Screen | First release behavior |
| --- | --- |
| Workouts | Show saved workouts immediately, with today's scheduled workout first when a plan exists. Tap a workout to start. Show **Resume** for an active session and **Create a workout** when the list is empty. |
| Active workout | Present ordered exercises with current sets, previous reps and weight, and the active notes. Let the user log reps and weight, add or skip a set, substitute an exercise, go back, and finish. Save entries as they are logged. |
| Summary and history | Show completed sets and comparable changes in reps or load, with an explicit reference date. Show partial coverage and missing baselines clearly. History gives access to older workouts and supports correction of logging mistakes. |
| Workout and plan editor | Create and reorder exercises and prescribed sets, save a reusable workout, and schedule workouts in a plan. Allow account-private custom exercises. |
| Profile | Show overall rank, benchmark coverage, and an original front/back anatomy map. Tapping a muscle region opens its rank, eligible lifts, and the data behind the result. A readable list provides equivalent access. |
| Settings | Manage units, time zone, optional benchmark inputs, AI connections, export, and account deletion. |

### Proposed rules for sets, notes, and comparisons

| Rule | Proposed default and edge cases |
| --- | --- |
| Previous per-set values | Use the most recent completed instance of the same workout and match the actual exercise, workout slot, set category, and ordinal. Show its date if it is older than last week. Missing or skipped sets stay blank. A substitution can use history for that exact variant when available, with its source labeled separately. |
| Last-week baseline | Use the previous local Monday–Sunday week and the matching planned occurrence. For unscheduled repeats, use the most recent completed session of the same workout in that week. Store the session's local date and IANA time zone at start so travel or a later settings change leaves the comparison stable. Label an older session as a separate fallback. Show a baseline message if no comparable session exists. |
| Fair comparison | Match the actual exercise variant and load convention before comparing. Compare load at the same reps or reps at the same load. When both change, show the values side by side. If displayed, volume uses only comparable completed working sets with compatible load conventions. Show substituted and skipped sets explicitly. |
| Permanent note | Save against the exercise slot in a reusable workout. Carry it into future sessions until edited or deleted. Keep editing an active session distinct from editing its workout template. |
| Temporary note | Carry from creation for seven calendar days in the note's original time zone, across matching workout slots. Store a fixed expiry instant and show it when saving. Editing keeps the expiry. The text stops surfacing at expiry, including after offline resume. Any separately logged substitution and set data remain in session history. |
| Logging and load | Preserve what the user entered and the original unit. Compare in a canonical unit with a defined precision. Distinguish total bar weight, load per dumbbell, added bodyweight load, and assistance. Keep each variant's convention explicit. Record planned and actual exercise separately. |

## Phase 0 · Product definition and research

- [ ] **UX-01** In progress. The Workouts → Active workout → Summary flow is implemented. Walk through one lift on a small phone with the keyboard open, including first use, repeat, and resume.
- [ ] **UX-02** Confirm previous-set matching, the weekly baseline, notes expiry, and how session corrections affect history. Capture examples for repeated workouts, skipped weeks, substitutions, travel, and daylight saving time.
- [ ] **CAT-01** Use the MuscleWiki Playground to evaluate exercise data, stable IDs, muscle metadata, and media capabilities. Estimate quota usage by search, details, and media, and record the proposed integration plan and license boundaries.
- [ ] **RANK-01** Inventory candidate benchmark sources and map their coverage across the intended muscle regions. Define the launch audience and which lifts and cohorts the evidence supports.
- [ ] **DATA-01** Map data flows and retention needs for account, sets, notes, benchmark inputs, support, telemetry, and AI integrations. Decide launch markets, controller and vendor responsibilities, and whether a DPIA or further review is required before processing live data.
- [ ] **TECH-01** Record mobile, API, database, identity, and hosting decisions. Prove an Android development build and establish a path to iOS device builds from the Windows development environment.

## Phase 1 · Workout logging prototype

- [ ] **CORE-01** In progress. Expo and TypeScript scaffold, Workouts/History/Profile navigation, and CI type and logic checks are in place. Verify native development builds and accessibility on iOS and Android.
- [x] **CORE-02** Seeded two recurring templates and an Olympus-authored catalog with stable IDs. Starting a workout snapshots the prescribed order, exercise references, and sets.
- [ ] **CORE-03** In progress. Previous values, reps and load, warm-up and working sets, skip, substitution, and persisted resume position are implemented. Verify force-close and resume against encrypted storage on a device.
- [x] **CORE-04** Added permanent and temporary notes, editable from the exercise. Automated checks cover carryover and the exact expiry boundary across daylight saving and time-zone changes.
- [x] **CORE-05** Added finish, summary, and history. Labeled sample sessions cover two weeks and include a substitution. Automated checks cover date selection, fallback, missing sets, and unit conversion.
- [ ] **CORE-06** Test one-handed use, readable set rows, screen-reader labels, large text, and loading/error recovery on both platforms. As an initial usability test, ask five testers to pick, start, and log a set without coaching and record where they hesitate.

## Phase 2 · Private tracker beta

- [ ] **EDIT-01** Add workout and plan creation, exercise search, custom exercises, scheduling, reordering, and archival. Edits and archiving preserve existing session history.
- [ ] **EDIT-02** Add unit and time-zone settings, history correction, and workout deletion. Define how a correction or deletion recomputes affected summaries and ranks.
- [ ] **AUTH-01** Add account registration, recovery, sign-in, and session revocation through the chosen identity provider. Define whether and how prototype data is imported before opening the beta. Verify sign-out, shared-device account switching, and authorization on every private operation.
- [ ] **SYNC-01** Add durable local writes, a per-account outbox, server idempotency, and an incremental pull cursor. Make pending, synced, and conflicted data visible when user action helps.
- [ ] **SYNC-02** Test concurrent edits, retries, deleted records, app upgrades, and crash recovery. Keep session completion atomic. Preserve conflicting user input and surface conflicts involving the same set, notes, or workout edits. Confirm that stale offline devices cannot restore deleted records or accounts.
- [ ] **DATA-02** Implement the isolation controls below and exercise the mobile API, database policies, sync, job queues, and exports with two distinct test accounts. Include valid IDs owned by the other test account in each authorization test suite.
- [ ] **DATA-03** Add export and account deletion with re-authentication, revoke AI and app access on deletion, and test local cleanup, active stores, vendors, and restore behavior. Include an in-app deletion path and the external web path required by Google Play for in-scope apps. [Apple account deletion guidance](https://developer.apple.com/support/offering-account-deletion-in-your-app/) · [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)

## Phase 3 · Strength profile and exercise provider

- [ ] **RANK-02** Build a reproducible benchmark pipeline and review the methodology with a qualified strength or sports-science reviewer. Establish coverage by lift, equipment, reference cohort, minimum sample size, and the set requirements for a valid score.
- [ ] **RANK-03** Implement versioned lift scores, supported muscle-region ranks, and the overall rank. Document evidence, eligibility, cutoffs, and calculation versions. Test threshold boundaries, units, missing inputs, stale sets, profile changes, corrections, and benchmark version upgrades.
- [ ] **RANK-04** Produce approved original artwork for the front/back character and seven distinguishable rank emblems. Use the first attachment for anatomy layout and the second for visual progression. Add rank labels and shapes alongside color. Test region selection and the equivalent accessible list.
- [ ] **RANK-05** Surface the lifts, cohort, coverage, date, and benchmark version behind each rank. Test first use, partially ranked profiles, unavailable benchmarks, and the experience for users who choose to omit optional inputs.
- [ ] **CAT-02** Implement the MuscleWiki adapter only after confirming API access, permitted retention, attribution, and supported capabilities for the selected plan. Keep external identifiers separate from the Olympus exercise and variant IDs used in workouts.
- [ ] **CAT-03** Verify quota exhaustion, outages, removed exercises, cache expiry, and licensing boundaries for exports and MCP. Confirm that provider unavailability leaves scheduled workouts, logged sets, and history usable through Olympus-authored labels or user-defined references where permitted.

### Strength methodology to validate

- **Reference populations.** Start with squat, bench press, and deadlift. Van den Hoek et al. provide age-, sex-, and weight-class comparisons for unequipped, drug-tested powerlifting competitions. OpenPowerlifting is a candidate dataset for reproducible cohort estimates. Describe the competitive population in the app, use aggregate cutoffs in the product, and evaluate whether repeated meet entries and small cohorts distort the comparison. Broader claims about recreational lifters need a suitable reference population. [Van den Hoek et al.](https://research.monash.edu/en/publications/normative-data-for-the-squat-bench-press-and-deadlift-exercises-i/) · [OpenPowerlifting data and license](https://old.openpowerlifting.org/data.html)
- **Workout evidence.** Prefer recent, comparable single-rep sets and evaluate a conservative, exercise-specific estimated one-rep max from eligible working sets. Mark estimates visibly. Before adopting any formula, test its error on held-out data and set rep and effort eligibility. The relationship between reps and relative load differs by exercise, and routine sets may fall short of maximal effort. Use a proposed 90-day data window during calibration and verify the user experience when old evidence expires. [Nuzzo et al.](https://doi.org/10.1007/s40279-023-01937-7)
- **Rank mapping.** Use **Bronze → Silver → Gold → Platinum → Diamond → Master → Greek God**. Choose percentile cutoffs after testing candidate cohorts. Treat the tiers as comparisons to a named reference group. Record the version, sample sizes, inclusion rules, and chosen cutoffs so results can be reproduced and explained.
- **Muscle regions.** Map each approved benchmark lift to named regions only where the proxy is defensible. Use eligible lift percentiles with published weights for each region. Evaluate a balanced aggregate across approved movement categories for the overall rank, with minimum coverage across categories. Publish minimum evidence for each score. Show **More data needed** for missing inputs and **Benchmark unavailable** for unsupported regions. Extending rank coverage to every displayed muscle group is research work with its own acceptance check.
- **Optional inputs.** Prefer age band, time-stamped bodyweight, and a user-selected comparison cohort when the model needs them. Document how the relevant bodyweight is selected for each lift and what happens when inputs are missing. Keep workout logging and personal comparisons available regardless of benchmark participation.

### MuscleWiki integration gate

The current free BASIC plan provides 500 monthly Playground calls. Direct API access starts with the paid TESTING plan, which MuscleWiki describes as suitable for testing. Select a production plan after validating features and expected usage. Until access and rights are confirmed, build and test with Olympus-authored seed data and user-created exercises. [MuscleWiki API pricing](https://api.musclewiki.com/pricing) · [MuscleWiki API FAQ](https://api.musclewiki.com/faq)

Use the official API with server-side credentials. Under the published terms, text metadata has a 30-day cache limit, thumbnails and body maps have a 24-hour limit, and video caching is transient. Keep thumbnail and body map caching client-private per the provider FAQ. Use in-app streaming and preserve branding and required legal attribution. Verify retention rights for external references in archived workouts before launch. Exclude licensed provider metadata and media from AI tool responses, training inputs, and exports unless explicit rights cover that use. [MuscleWiki API terms](https://api.musclewiki.com/api-terms) · [MuscleWiki API FAQ](https://api.musclewiki.com/faq)

## Phase 4 · AI planning via MCP

- [ ] **MCP-01** Select two launch clients and pin a mutually supported MCP protocol version. Build a remote Streamable HTTP endpoint using the applicable authorization and discovery requirements, with a connection screen showing requested access and revocable grants. [MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization) · [Streamable HTTP transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)
- [ ] **MCP-02** Start with `create_exercise_draft`, `create_workout_draft`, and `create_plan_draft`. Allow multiple linked drafts and provide only the caller's draft status and approved lookup data if needed. Validate typed inputs, client references, units, owner scope, limits, and schedules through the same domain rules as mobile editing.
- [ ] **MCP-03** Let the user preview, edit, apply, or discard the draft in Olympus. Apply a linked plan and its dependencies in one transaction. Recheck access and current versions at apply time, and make both submission and application safe to retry.
- [ ] **MCP-04** Scope each tool to the authenticated user and authorized action. Validate issuer, audience, expiry, and scopes as appropriate to the token type. Limit initial access to drafting and its supporting reads. Keep workout history, notes, and benchmark inputs outside that grant. Verify grants can be revoked promptly and that logs omit draft text and tokens.
- [ ] **MCP-05** Run end-to-end checks for connect → draft → apply → sync → revoke with both clients. Cover expired or revoked grants, duplicate submission, invalid references, partial failure, cross-account isolation, and disabled integration.

## Phase 5 · Release and operations

- [ ] **SHIP-01** Run real-device release checks on iOS and Android. Cover a new account, a workout with weak connectivity, a second-week comparison, account switching, a rank with partial coverage, provider fallback, and a draft from each supported MCP client.
- [ ] **SHIP-02** Prepare store listing, accessibility checks, privacy disclosures, support contact, and store data declarations. Confirm target market requirements and evidence from the privacy and security review. [Apple account deletion guidance](https://developer.apple.com/support/offering-account-deletion-in-your-app/) · [Google Play user data policy](https://support.google.com/googleplay/android-developer/answer/10144311)
- [ ] **SHIP-03** Exercise restore, migration rollback or forward recovery, grant revocation, privacy requests, and incident handling. Assign owners and alert thresholds for failed sync, API errors, startup crashes, and provider quota.
- [ ] **SHIP-04** Review usability and beta health. Initial measures are time from opening Workouts to logging the first set, workout completion, resumed sessions, sync reliability, and how often the weekly comparison is available. Agree on release targets after measuring the beta baseline, using aggregate counts with no workout contents.
- [ ] **SHIP-05** Release gradually. Keep ranks, MuscleWiki, and MCP individually controllable when a launch dependency is unresolved. Record which features and markets were enabled for each release.

## Proposed architecture and privacy controls

Start with one React Native app and a TypeScript domain layer shared by the mobile app, API, and MCP adapter. Use an encrypted, account-scoped SQLite store with keys in platform secure storage. For the private beta, add a small API, managed identity, and PostgreSQL. Place long-running sync support, exports, deletion, and rank recomputations behind bounded background jobs. Keep the provider adapter and ranking model separately configurable. [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) · [Expo storage guidance](https://docs.expo.dev/develop/user-interface/store-data/) · [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

| Data | Ownership and lifecycle |
| --- | --- |
| Exercise variants and muscle regions | Shared Olympus-authored entries and private custom entries have stable internal IDs. Provider mappings and short-lived provider metadata have a separate lifecycle. |
| Plans and workout templates | Account-owned entities with ordered weeks, scheduled occurrences, and stable exercise slots. Changes apply to future sessions. |
| Sessions and sets | Account-owned workout snapshots and actual results. Use immutable IDs and versioned corrections. Associate performed sets with the actual exercise variant and unit convention. |
| Notes | Account-owned text keyed to workout exercise slots. Apply expiry consistently on device and server. Define purge and backup rules for expired text under the retention policy. |
| Profiles, ranks, and cohorts | Keep users' profile inputs, optional bodyweight history, and computed ranks private. Shared benchmark tables hold aggregate reference data and versioned cutoffs. |
| AI drafts and connections | Store owner, client, scope, status, and expiry. Expire discarded or abandoned content per the retention policy. Keep only the audit metadata required for troubleshooting and accountability. |

- **Account isolation.** Plan for logical per-account isolation in a shared database. Derive account ownership from a verified identity and enforce it on every server operation. Use owner-aware foreign keys and default-deny row-level security for private records. Keep application roles subject to those policies and privileged maintenance roles separately controlled and audited. Verify the same boundaries in local caches, object paths, sync cursors, queues, and signed export downloads.
- **Device and sync.** Use account-specific cache keys, encryption keys, and outboxes. Lock or clear the local cache when signing out and surface pending unsynced data before any discard. Use client mutation IDs, server versions, and deletion markers with a defined offline support window. Require stale clients to re-sync before sending changes after that window.
- **Privacy and lifecycle.** Treat free-text notes and strength profile data as sensitive during design. Document purpose and an Article 6 lawful basis per activity, then assess Article 9 applicability for contents and inferences that qualify as health data. Review minimization, optional inputs, rights requests, vendor agreements and transfers, retention, expiry, and deletion from active replicas and restored backups. Consider EU-region hosting for an EU-first release and review actual processor and support access locations. [GDPR, including Articles 5, 6, 9, 12–22, 25, 28, 32, 35, and 44–49](https://eur-lex.europa.eu/eli/reg/2016/679/)
- **Operations and ISO alignment.** Encrypt in transit and at rest. Restrict support access and audit privileged actions. Keep workout content, notes, tokens, and profile inputs out of routine logs and crash reports. Document risk ownership, access reviews, vendor checks, tested backups, and incident response. Review potentially applicable laws by market, and treat any ISO/IEC 27001 certification effort as its own organizational decision with a defined scope. [GDPR security and breach provisions](https://eur-lex.europa.eu/eli/reg/2016/679/) · [ISO/IEC 27001](https://www.iso.org/standard/27001)

## Decision log

| Decision | Working assumption | Revisit by |
| --- | --- | --- |
| D-01 · Release audience | Adult self-directed lifters on iOS and Android. Plan on an EU-first beta and verify legal and store obligations for the actual markets. | Before collecting beta data |
| D-02 · Workout rules | Monday-start comparison week, seven-calendar-day temporary carryover, and slot-scoped permanent notes. | UX-02 |
| D-03 · Platform and storage | Expo, TypeScript, encrypted device storage, and PostgreSQL with per-account authorization. Managed identity and hosting vendors are open. | TECH-01 with DATA-01 |
| D-04 · Exercise catalog | Olympus-authored catalog during free prototyping. Decide on a paid MuscleWiki tier or another licensing arrangement before connecting the app. | CAT-01, before CAT-02 |
| D-05 · Benchmarks | Calibrate supported lifts first. Rank weights, thresholds, cohorts, and any minimum coverage for overall rank are open pending evidence review. | RANK-02 |
| D-06 · AI write behavior | AI creates private drafts. Users review and save them in the app. Target clients and protocol version are open. | MCP-01 |
| D-07 · ISO scope | Use ISO/IEC 27001 as a reference for security management. Decide separately whether organizational certification is a launch or business requirement. | DATA-01 |
