# Web 1.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans if available, otherwise execute task-by-task with test-first development and independent review. Steps use checkboxes for tracking.

**Goal:** Port the accepted iOS experience to a responsive, accessible browser app while preserving honest session-only data behavior.

**Architecture:** Same Expo Router/React Native Web app, domain and content; platform-specific in-memory repository. Static HTTPS hosting. No backend, persistent browser notes, account, sync or PWA.

**Tech Stack:** Expo Router web static export, React Native Web, TypeScript, Playwright, axe, approved static hosting provider.

**Spec:** R15 in `docs/02_PRODUCT_REQUIREMENTS.md`; `docs/03_UX_AND_COPY.md`, `docs/06_ARCHITECTURE.md`, `docs/07_DATA_AND_CONTRACTS.md`, `docs/08_PRIVACY_SAFETY.md`, `docs/09_TESTING.md`, `docs/10_RELEASE_AND_ENVIRONMENTS.md`.

## Global constraints
- Requires accepted iOS release candidate and owner go-ahead. Do not copy prototype localStorage implementation. No sensitive browser persistence, no private URL state, no cloud or analytics. Explicit storage disclosure. Separate staging/prod origins. Same content approval gate.
- Core runs offline after page load; no guarantee of offline reload. No automatic deployment. No iOS-only imports in web bundle. iOS regression required after shared changes.

## Review focus
- Reload, close, BFCache or duplicate tab must not restore private records (tasks W1/W3).
- Browser back and direct dynamic routes must not save or expose drafts (W2).
- Screen reader and keyboard must reach all actions and dismiss dialogs (W2/W3).
- Static exports must not contain user data and headers must not break framework load (W3/W4).
- Shared fixes must not regress SQLCipher iOS behavior (W4).

## W1 — Memory repository and platform boundary
**Files:** `src/storage/memory.web.ts`, platform repository selector, `src/platform/privacy-cover.web.ts`, `__tests__/repository/memory-web.test.ts`.
**Consumes:** Repository interface. **Produces:** `createWebRepository(): Repository` and `resetWebSession()` that clear all maps/settings and session/drafts; lifecycle hook clears on pagehide/persisted pageshow, clears drafts on hidden.
- [ ] Write failing contract tests: ordering, CRUD, duplicate pair idempotent, new instance empty, wipe resets, pagehide clears private records, no access to any browser persistent storage. Inject throwing localStorage/IndexedDB/sessionStorage stubs.
- [ ] Run fail; implement memory adapter and browser lifecycle only. Ensure no native encryption modules in web import graph; no user data in DOM after reset. No storage or network fallback. `init` resolves immediately.
- [ ] Run contract tests and iOS domain regression. Commit `feat: session-only web repository`.

## W2 — Responsive and accessible screens
**Files:** `src/ui/` web-responsive tokens/components as needed, feature screens and platform date picker, `app/` route changes, `__tests__/ui/web.test.tsx`, `web-tests/core.spec.ts`.
- [ ] Tests: full four experiences via web, all actions reachable by keyboard, 320px/desktop/200% zoom no overflow, dialogs trap/restore focus, date input validates past/invalid values, disclose session-only before entry, no misleading “saved on device”, back leaves without saving, reload goes Welcome; dynamic detail route uses in-memory ID without static enumeration; direct route safe fallback.
- [ ] Run fail; implement responsive styles and accessible native HTML semantics where needed, web route detail within `/waiting-room`, visible focus, document title and error handling. User data never in href/history/query. Retain iOS design and core logic.
- [ ] Run component and Playwright tests; verify keyboard and screen reader manually. Commit `feat: responsive web experiences`.

## W3 — Static build, security and browser verification
**Files:** `package.json` web scripts, `app.config.ts`, static hosting header/routing example, `web-tests/privacy.spec.ts`, `web-tests/accessibility.spec.ts`, CI web jobs.
- [ ] Tests T14/T15/T17: reload, new tab, pagehide/BFCache restore empty; inspect localStorage/IndexedDB/sessionStorage, URL, network and build output for synthetic marker (must not appear); blocked storage works; offline after load; direct links and 404; no third-party requests; axe no serious/critical violations, manual WCAG AA check.
- [ ] Run fail; add `npm run web` and `npm run build:web` static export, isolated environment configuration and approved security headers. Use static assets only; no analytics or tracking. Test CSP with actual export; document exceptions rather than broad unsafe directives. Do not cache private state.
- [ ] Run `npm run build:web`, serve dist locally, Playwright Chromium/WebKit and accessibility checks. Record actual results. Commit `chore: secure static web export`.

## W4 — Staging, regression and web release gate
**Files:** `docs/release/web-rc.md`, `docs/TRACEABILITY.md`, `README.md`, CI deploy documentation.
- [ ] Execute all web acceptance tests, iOS regression unit/component/native checks, privacy policy and content approval validation. Test separate HTTPS staging/prod origins, staging noindex, headers, network and browser history. Staging deployment requires authorization; no automatic public release.
- [ ] Record tests, host/provider config, commit, limitations (session-only, no offline reload), unresolved issues and rollback method. No P0/P1. Owner approves actual release. Commit `chore: verify web release candidate`.
