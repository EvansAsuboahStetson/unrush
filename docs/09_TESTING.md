# Testing and acceptance

All tests use synthetic data. CI must run `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:ci`, `npm run validate:content`, `npx expo-doctor` (record SDK-supported invocation), plus relevant platform build. Agent creates scripts and README. Tests below are minimum; map IDs and evidence in TRACEABILITY.md. Test failure blocks release; simulator is not proof of device encryption.

| Test ID | Assertions | Requirements |
|---|---|---|
| T01 | fresh launch welcome; decline no persisted consent; accept once, restart Home; all core flows without network | R01 R02 R10 |
| T02 | each six moods maps exactly; skip unsure; 0 valid, 10 valid, NaN/11/decimal/string invalid; choose another experience | R03 R09 |
| T03 | whitespace-only rejected; 1000 code points allowed, 1001 rejected; blank next step null, 301 rejected; SQL-like and HTML-like text roundtrips as literal | R04 R11 |
| T04 | local-date tests pass in any TZ (CI also runs Pacific/Auckland); today at 23:59:45 rejects if no future minute; tomorrow next local 09:00 across DST; past custom rejects; unchanged overdue date editable; timezone change preserves instant | R04 R05 |
| T05 | create, list ordering/due equality, pagination limit+1, edit, handled/reopen, deletion confirm/cancel, restart persistence iOS; duplicate save no duplicate rows | R04 R05 R11 |
| T06 | all 100 unique questions across four perspectives are reachable; swipe and button navigation respect bounds and Reduce Motion; users can finish with no input or save; Exit stays visible; optional draft discards on return, exit, or background; neutral invitation stays untimed | R06 R18 |
| T07 | fake clock: 60s finish at 60s, pause/resume excludes pause, early end, untimed no auto-end; opt-in soft touch only on an elapsed end; background 3min elapsed; backwards clock no negative | R07 |
| T08 | Enough no text works; explicit save tomorrow creates one thought; invalid text blocks save not exit; cancellation no write | R08 |
| T09 | save pair only with both valid and consent; skip no write; same pair retry idempotent; after > before same completion copy; no thought link | R09 |
| T10 | wrong/missing key fails closed, fresh DB rotates stale key, no plaintext file opens without key, migrations rollback on failure, injected disk failure surfaces error | R11 R17 |
| T11 | wipe deletes key + DB/sidecars, clears memory and onboarding; injected partial wipe blocks access/retry; kill mid-wipe and restart completes wipe; no stale data after reinstall | R12 R17 R18 |
| T12 | VoiceOver logical order, labels, max Dynamic Type, dark/light contrast, 44pt touch targets, Reduce Motion, timer not announced every tick; keyboard & 200% zoom web | R13 |
| T13 | staging and prod installed side by side, data and settings isolated; build uses intended environment/ID; no accidental prod OTA update | R14 |
| T14 | web reload/close clears, no private data in storage/network/URL, BFCache clears, browser back no save; keyboard navigation, responsive widths, direct routes | R15 |
| T15 | proxy/network inspection synthetic flows: no app data outbound; no third-party SDK telemetry; no permissions or purchase/account prompts | R16 |
| T16 | force background shows privacy cover in iOS switcher; backups exclude DB/sidecars; device locked key unavailable handled; no private log | R18 |
| T17 | content schema/version/unique IDs, evidence crossref, Help visible each route; all prompts optional; review flag blocks public release | R10 R19 R20 |
| T18 | 1000 records, pagination and cold/warm startup on documented iPhone; measure without real data; storage failure retry, no false success | R17 |

## Suites
- Pure unit: recommendations, validators, calendar/time, reducer, session completion.
- Repository contract: web memory and iOS adapter (native integration tests), migrations, transactions, error paths and wipe fault injection. Test SQLCipher against actual development build; mock only for component tests.
- Component: React Native Testing Library; screen labels, skip, errors, selected controls, disabled states and focus where testable.
- E2E iOS Maestro: welcome -> Home -> check-in -> save thought -> restart -> edit -> mark handled -> reopen -> delete -> slow timer -> closure -> wipe. Use fixture/clock injection for fast test, plus real manual timer. Verify actual iPhone with release-like build, oldest supported iOS and latest stable iOS available. If unavailable, report missing gate.
- Web Playwright: Chromium and WebKit, responsive mobile/desktop, refresh/reopen, BFCache, direct route, keyboard, axe scan and manual screen reader. Test HTTPS staging headers and outbound network. No private data in artifacts.

## Release defect policy
P0: safety/security leak, destructive data loss, wrong environment, severe crash. P1: broken core flow, inaccessible core flow, false save, critical copy issue. No open P0/P1; P2 requires owner signoff. Attach actual test outputs, device/OS and build commit, build identifiers, manual checklist, privacy review. No invented pass status.
