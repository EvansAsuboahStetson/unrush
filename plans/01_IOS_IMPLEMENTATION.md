# iOS 1.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans if available, otherwise execute task-by-task with test-first development and independent review. Steps use checkboxes for tracking.

**Goal:** Deliver a real, local-first iOS wellness app with the four specified experiences and a verifiable release candidate.

**Architecture:** Expo Router screens call application use cases, pure domain functions and a repository interface. SQLCipher + SecureStore provide native persistence; a test repository supports unit/component tests. No backend.

**Tech Stack:** Expo, React Native, TypeScript, npm, SQLCipher/expo-sqlite, expo-secure-store, expo-crypto, Jest/jest-expo, RNTL, Maestro, EAS, GitHub Actions.

**Spec:** `docs/02_PRODUCT_REQUIREMENTS.md` and `docs/03_UX_AND_COPY.md` through `docs/10_RELEASE_AND_ENVIRONMENTS.md`; `contracts/domain.ts`, `content/experiences.en.json`.

## Global constraints
- iOS first; no web product implementation until iOS RC accepted. No Android, network backend, tracking, AI, accounts, ads, subscriptions, social, notifications or sensitive permissions.
- All private persisted data encrypted; no plaintext fallback. No real user data in development. No public deployment or paid resource without owner authorization.
- Content draft gate blocks public release. All UI flows work without forced disclosure, session completion, or ratings. Help always available; no clinical claim.
- Strict TypeScript, pinned compatible dependencies and lockfile. No sensitive logs, URL payloads or screenshots. Stage/prod application IDs distinct.

## Review focus
- A stale Keychain key on reinstall or interrupted wipe must not resurrect old data (task 3).
- A near-midnight date choice and DST transition must not store an accidental past time (task 2).
- Duplicate taps and retries after ambiguous commits must not duplicate data (tasks 3, 5, 8).
- Timer background/resume and wall-clock rollback must not yield negative time or repeat completion (tasks 2, 7).
- VoiceOver, large text and app-switcher privacy must work on real iPhone, not just a mocked screen (tasks 4, 9, 10).

## Task 1 — Foundation, configuration and CI
**Files:** `package.json`, lockfile, `.nvmrc`, `tsconfig.json`, lint/format configs, `app.config.ts`, `eas.json`, `.env.example`, `.github/workflows/ci.yml`, `app/_layout.tsx`, `app/index.tsx`, `README.md`, `docs/TRACEABILITY.md`, `docs/adr/0001-toolchain.md`, `__tests__/config.test.ts`.
**Produces:** runnable development app with variant validation and script contract; canonical `contracts/domain.ts` types.
- [ ] Audit repo/toolchain; preserve package. Record current stable compatible Expo SDK/Node and iOS deployment target. Scaffold in temp if needed, merge only intended app files, pin dependencies.
- [ ] Write config tests: development/staging/prod maps to distinct bundle IDs and visible names; missing/invalid variant throws; updates disabled. Verify initial tests fail before mapping.
- [ ] Implement `getVariantConfig(variant: string | undefined)` (extract pure module as needed), configure native app and EAS profiles from example; no default production. Add `npm run ios`, `start`, `lint`, `typecheck`, `test:ci`, `validate:content` scripts; native modules installed via Expo compatibility tooling. Add placeholder screen and content validation script entry (fully implement task 2).
- [ ] Run `npm ci`, lint, typecheck, config test, Expo doctor, simulator/development build if available. Record versions and limitations. Commit `chore: bootstrap iOS workspace and isolated variants`.

## Task 2 — Pure domain and content
**Files:** `src/domain/{recommendation,validation,revisit,timer}.ts`, `src/content/{registry,validate}.ts`, `scripts/validate-content.ts`, `__tests__/domain/*.test.ts`, `__tests__/content.test.ts`.
**Consumes:** types in contracts/domain.ts. **Produces:** exact functions in data contract and `getContent()` typed immutable registry; `validateContent(raw: unknown): string[]` returns errors (empty if valid).
- [ ] Write failing tests: `recommend('upset')==='perspective'`, all six mapping cases; invalid rating false and 0/10 true; trimmed thought and null next step; 1000 Unicode code points accepted/1001 rejected; control character error; date rules T04 with TZ America/New_York and DST date 2027-03-14, 23:59:45 local no future minute; unchanged overdue edit valid; future custom canonical. Timer T07: start 0, pause 10s, resume 20s, tick at 70s -> finished 60s; untimed no auto-finish; rollback no negative. `validateContent` rejects duplicate/unknown IDs, missing evidence IDs, wrong durations, invalid review status. All actual content passes structural validation but draft fails release review gate.
- [ ] Run `npm run test:ci -- --testPathPatterns=domain` (adapt Jest flag to pinned version and record). Expect failure until implementation.
- [ ] Implement pure functions exactly in data contract; distinguish editing old overdue time from rescheduling. Content validator checks schema, E01–E08, recommendation map completeness, six invitations, four prompts, version/review status. Add CLI exit nonzero for invalid schema; separate `--release` rejects unapproved draft. Use system local calendar helper with injected clock.
- [ ] Run domain/content tests and `npm run validate:content`; normal pass, release gate currently expected fail. Commit `feat: implement deterministic psychology-informed domain`.

## Task 3 — Native repository, encryption and wipe
**Files:** `src/storage/{repository,sqlite.ios,migrations,key.ios}.ts`, `src/platform/{clock,ids}.ts`, `plugins/` native backup protection if necessary, `app.config.ts`, `__tests__/repository/*.test.ts`, native integration harness.
**Consumes:** Repository, Thought, RatingPair, Settings contracts. **Produces:** `createIOSRepository(): Repository`, test-memory repository for tests only (not production web implementation), typed error mapping, `wipeAll` as specified.
- [ ] Write repository contract tests for T05/T09/T10/T11: ordered pagination, literal SQL-like text, update missing fails, delete missing idempotent, retry identical rating succeeds/no duplicate, migrations rollback, key mismatch no plaintext/new DB, DB missing rotates stale key, failed wipe locks access, kill mid-wipe resumes. Add injected fault tests and actual native encryption check instructions.
- [ ] Run repository tests; expect failures. Implement encrypted initialization and migrations before any read, parameterized CRUD and serialized transactions. Wipe marker with non-sensitive state, close/delete all files and key, reinitialize only after verification. Apply file protection/backup exclusion and verified app-switcher cover hooks in cooperation with task 9. Production never selects test repository as fallback.
- [ ] Run unit/integration tests; build development client with SQLCipher; verify native DB file cannot be read without key, backups excluded, locked key handled, wipe/reinstall works. If no native environment, mark blocked and do not claim encryption validated.
- [ ] Commit `feat: encrypted iOS repository and deletion lifecycle`.

## Task 4 — Shell, design system, onboarding, home, help
**Files:** `src/ui/{tokens,theme,components}.tsx`, `src/providers/{RepositoryProvider,AppProvider}.tsx`, `src/features/{welcome,home}/`, `app/{_layout,index,welcome,home,help,privacy}.tsx`, `assets/`, `__tests__/ui/shell.test.tsx`.
**Consumes:** repository and settings; content registry. **Produces:** `Screen`, `PrimaryButton`, `QuietButton`, `ChoiceCard`, `RatingControl`, `HelpLink`, app providers and route shell.
- [ ] Write failing tests T01/T12/T17: declined age gate stores nothing; accept persists and restart goes Home; Help always reachable even on storage init error; Home four direct actions; no required rating or account; buttons labeled and large-text layout scrollable.
- [ ] Implement tokens, shared accessible primitives, route startup gate, welcome, Home, Help and bundled draft privacy content. Use explicit storage unavailable messaging with retry and ephemeral exercises; no false save or bypass 18+ attestation. Store settings only after successful init. Draft policy visibly incomplete for private development; release gate requires owner contact/review. No remote links except intentional help/privacy.
- [ ] Run component tests, visual check in simulator dark/light and large fonts, screen reader label review. Commit `feat: accessible app shell and onboarding`.

## Task 5 — Waiting Room end-to-end
**Files:** `src/application/waiting-room.ts`, `src/features/waiting/`, `app/experience/waiting.tsx`, `app/waiting-room/{index,[id]}.tsx`, `__tests__/ui/waiting.test.tsx`, `.maestro/waiting.yaml`.
**Consumes:** repository, `normalizeThought`, `resolveRevisit`, `isDue`, injected clock/IDs, shared components. **Produces:** create/edit/markHandled/reopen/delete use cases from data contract and reusable `ThoughtEditor` component used by Enough.
- [ ] Write failing tests T03–T05: empty error, 1001 rejected, valid save exact normalized values, no-date null, date future, no notification copy, cancel no write, invalid route safe, handled/reopen, delete confirm and cancel, write failure retains draft and retry uses stable ID. Synthetic 1000 rows page correctly. Verify no duplicate on rapid tap or ambiguous commit (retry reads same ID, checks intended fields).
- [ ] Implement use cases and editor/list/detail; actual local date/time picker and validation, accessible list sections, sort, paginated queries. Editor distinguishes direct list path and guided session finish. Clear unsaved on background per lifecycle contract. Show no notification was sent.
- [ ] Run component, domain, repository tests and Maestro on available simulator/device. Commit `feat: mental waiting room`.

## Task 6 — Check-in and Perspective
**Files:** `src/application/session.ts`, `src/features/{check-in,perspective}/`, `app/check-in.tsx`, `app/experience/perspective.tsx`, `app/finish.tsx` (navigation shell), `__tests__/ui/check-in-perspective.test.tsx`.
**Consumes:** recommend, content, providers, rating control. **Produces:** in-memory `Session` and route controller `startSession(mood, before, override?)`, `exitSession()`, reflection draft local-only.
- [ ] Tests T02/T06: all states and skip map, unset rating not 0, change recommendation, choose any direct experience, no text persisted, background clears draft, neutral slow alternative, back/cancel no writes. Missing session on direct route safely starts an unsure session or Home.
- [ ] Run fail; implement check-in and perspective, recommendation reason from JSON, transient text and consent-free skip. Provide Finish shell with return home; task 8 completes ratings. No clinical evaluation.
- [ ] Run tests; verify actual navigation and VoiceOver. Commit `feat: optional check-in and perspective exercises`.

## Task 7 — Life in Slow Motion
**Files:** `src/features/slow/`, `app/experience/slow.tsx`, `__tests__/ui/slow.test.tsx`, `.maestro/slow.yaml`.
**Consumes:** timer reducer, registry, clock, session. **Produces:** `TimerDisplay`, invitation selection, timer controller; foreground recalculation.
- [ ] Tests T07: default 60s, duration selection, pause/resume, end early, untimed, foreground after expiry -> once complete, rollback nonnegative, no per-second accessibility announcement. All six invitations accessible and safety text present.
- [ ] Run fail; implement timer with clock anchor, background recompute and cleanup intervals on unmount. No audio/push or foreground forcing. End opens Finish; skip exits; no failure label.
- [ ] Run tests and manual real timer/background on iPhone if possible. Commit `feat: real-world slow moments`.

## Task 8 — Enough and optional rating pair
**Files:** `src/features/{enough,finish}/`, `app/experience/enough.tsx`, `app/finish.tsx`, `src/application/session.ts`, `__tests__/ui/enough-finish.test.tsx`.
**Consumes:** ThoughtEditor/createThought, repository, session and rating validation. **Produces:** `completeSession(session, after, explicitConsent, deps)` as data contract.
- [ ] Tests T08/T09: empty close works, explicit tomorrow save at next local 09:00, cancel no write, no pre => no post, 0 before and 10 after save if explicit, missing/invalid either => no save, retry idempotent, worse rating same neutral copy, leave clears draft/session.
- [ ] Run fail; implement Enough and Finish, use same editor validation and explicit save. Stable rating ID; no linked thoughts; no stats/streak. If storage unavailable show unsaved and allow exit.
- [ ] Run tests; commit `feat: end-of-day closure and private optional feedback`.

## Task 9 — Settings, lifecycle, privacy hardening
**Files:** `src/features/settings/`, `app/settings.tsx`, `src/application/settings.ts`, `src/platform/privacy-cover.ios.ts`, `plugins/` or tracked native files, `__tests__/ui/settings.test.tsx`, `.maestro/wipe.yaml`.
**Consumes:** repository wipe, session controller, theme. **Produces:** `wipeData(deps)` and platform privacy lifecycle integration.
- [ ] Tests T11/T12/T16/T17: confirm/cancel delete all, failed wipe retains locked state and retry, success returns welcome; motion override; sensitive draft clears on background, foreground retry after lock; policy/help links and version present. Add secret scan and network audit instructions.
- [ ] Run fail; implement Settings, data deletion, lifecycle cover before native snapshot, clear sensitive drafts, no private log. Test actual native backup exclusion/file protection, app switcher and device lock, not just JS state. Ensure Help available if storage/wipe blocked. No forensic deletion claim.
- [ ] Run tests and manual device checklist; commit `feat: privacy controls and native lifecycle protections`.

## Task 10 — iOS release candidate and owner acceptance
**Files:** `.maestro/`, `docs/TRACEABILITY.md`, `docs/release/ios-rc.md`, `README.md`, legal/support page source (informational only), assets and CI release checks.
- [ ] Execute all T01–T18 relevant to iOS; verify network proxy, screen reader, Dynamic Type, performance, no telemetry, dependency/license/secret scans. Record actual logs, device/OS, commit, issues. Check review gate against actual content approval; owner supplies policy/legal support details. Don't fake approval.
- [ ] Validate stage/prod identities and side-by-side isolation. Build staging only if authorized. Verify production candidate with current Apple SDK/requirements. Run TestFlight distribution only if approved; public submission separate approval. Include encryption export assessment.
- [ ] Record requirements and blockers, no open P0/P1, owner accepts RC evidence. Only now start web plan. If signing or device unavailable, hand off exact pending steps and keep phase 2 product gated. Commit `chore: record iOS release candidate verification`.
