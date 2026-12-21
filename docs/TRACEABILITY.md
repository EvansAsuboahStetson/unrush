# iOS requirement traceability

Host tests exercise deterministic behavior, native SQL statements against an in-memory host SQLite database, and React Native components. The native simulator evidence and remaining physical-device/owner gates are in [the RC report](release/ios-rc.md). Only the listed slices are verified by host tests.

| Requirement | Implementation | Test / verified slice | Remaining gate |
|---|---|---|---|
| R01 | `AppProvider.tsx`, `app/welcome.tsx`, `shell.tsx` | T01 `shell.test.tsx`, decline and assent controls | Signed-device launch, direct links and offline regression |
| R02 | `app/home.tsx`, `shell.tsx` | T01 `shell.test.tsx`, every Home entry | Signed-device smoke |
| R03 | `check-in.tsx`, domain recommendation and validation | T02 `core.test.ts`, `check-in-perspective.test.tsx` | Signed-device accessibility |
| R04 | `thought-editor.tsx`, `application/waiting-room.ts`, domain revisit and validation | T03–T05 `core.test.ts`, `waiting.test.tsx`, `repository.test.ts` | Device date picker, DST display and failed-write recovery |
| R05 | `waiting.tsx`, `waiting-room/`, storage adapter | T04–T05 `core.test.ts`, `repository.test.ts`, Due boundary, ordering, update and delete | Signed-device list actions and confirmation |
| R05, R12, R16, R18 | [ADR 0013](adr/0013-thought-export.md), saved snapshot, `export-thoughts.ts`, `export-thoughts.tsx`, `ThoughtExporter` | `repository.test.ts`, `export.test.tsx`, `.maestro/solo-export.yaml` | Physical Files permissions, VoiceOver, cancellation, largest text and privacy review |
| R14, R16 | `.github/workflows/ci.yml`, `scripts/ios-ci.sh`, `inspect-solo.py` | Release simulator, solo identity checks, all Maestro journeys and `scripts/test-ios-ci.sh` for timing and failure handling | Verify hosted timing summary |
| R06 | `perspective.tsx`, `question-card.tsx`, `domain/perspective.ts`, `content/experiences.en.json`, `ui/dream.tsx` | T06/T12/T17: 100 distinct questions, navigation bounds, both swipe directions, Reduced Motion, temporary writing. The four perspective-related Maestro flows passed on iOS 27.2 with synthetic drafts, and the encrypted QA store remained byte-for-byte unchanged across the no-writing swipe and direct paths. | Recheck VoiceOver and draft clearing on physical iPhone |
| R07 | `slow.tsx`, `app/experience/slow.tsx`, domain timer | T07 `core.test.ts`, `slow.test.tsx`, Maestro slow and worlds cover the untimed default, idle controls, touch recovery, explicit countdown and no repeat haptic after interruption or preference changes | Check actual lock/foreground, clock change and announcements |
| R08 | `app/experience/enough.tsx`, reusable Waiting Room editor | T08 `enough-finish.test.tsx`, explicit next-local-morning save | Signed-device skip and save |
| R09 | `finish.tsx`, `application/session.ts` and SQLCipher adapter | T02/T09 `core.test.ts`, `enough-finish.test.tsx`, `repository.test.ts`, including inclusive zero and retry | Verify signed-device skip and consent |
| R10 | Expo Router core routes, `app/help.tsx`, bundled content and SQLCipher | T01/T17 `shell.test.tsx`, `content.test.ts` and local route smoke | Airplane mode and Help across all routes on device |
| R11 | `storage/sqlite.ios.ts`, `key.ios.ts`, `repository.ts`, `migrations.ts` | T05/T10 `repository.test.ts`, actual SQL and injected boundary failures. On iPhone, unkeyed schema rejection, Complete protection, backup exclusion and Keychain accessibility class verified. | Live Keychain lock, actual backup and sidecar protection |
| R12 | `app/settings.tsx`, `settings.tsx`, `AppProvider.tsx`, native wipe | T11 `repository.test.ts`, `settings.test.tsx`, restart recovery and confirmation | Physical wipe/termination/reinstall |
| R13 | `ui/primitives.tsx`, `AppProvider.tsx`, `question-card.tsx`, screens | T12 host accessibility roles and motion control, bidirectional swipes with Reduce Motion, and maximum Dynamic Type question navigation, fixed Exit and Finish verified on iPhone simulator | VoiceOver, maximum Dynamic Type, contrast and Reduce Motion on physical devices |
| R14 | `app.config.ts`, `src/config/variant.ts`, `eas.json` | T13 `config.test.ts` and generated config evidence | Authorized signed staging/production builds installed together |
| R15 | iOS RC gate and `plans/02_WEB_IMPLEMENTATION.md` | T14 deferred | Implement only after iOS RC and owner approval |
| R16 | Dependency lock, iOS app config, Help links | T15 dependency/config inspection; runtime proxy test pending | Verify real signed binary and manifest/data disclosure |
| R17 | `domain/errors.ts`, `AppProvider.tsx`, `repository.ts`, save/retry views | T10/T11/T18 `repository.test.ts`, `waiting.test.tsx`, write error and fail-closed retry | Device disk error/lock and device performance |
| R18 | `modules/unrush-privacy/ios/UnrushPrivacyModule.swift`, `AppProvider.tsx`, keyed draft/list views | T06/T11/T16 `check-in-perspective.test.tsx`, `repository.test.ts`, iPhone file protection and backup exclusion attributes | Switcher snapshots, actual backup and locked device |
| R19 | `content/experiences.en.json`, `validate.ts`, `settings.tsx` | T17 `content.test.ts`, version and structural validation | Version/hash and written expert review; real support contact |
| R20 | RC report, content release check and specification checklist | T17 draft deliberately fails `validate:content -- --release` | Owner acceptance, legal policy/privacy labels, signing and no unresolved P0/P1 |

## Living sky

| Requirement | Implementation | Verification | Remaining gate |
|---|---|---|---|
| R02, R07, R13, R16 · Shared local sky and timed moon | `app/_layout.tsx`, `src/domain/sky.ts`, `src/ui/dream.tsx`, `src/features/slow.tsx` | `sky.test.ts` checks local boundaries, pause, resume, completion and untimed. `sky.test.tsx` checks refresh and static motion. | Physical-device interaction and contrast review |
| R10, R12, R13, R16 · Optional offline weather | `src/ui/atmosphere.tsx`, `src/features/settings.tsx` | `sky.test.tsx` checks selection, restart, focus, foreground and reduced motion. `.maestro/sky.yaml` exercises both effects and Clear. | On-device accessibility and network capture |

## Set something down

| Requirement | Implementation | Verification | Remaining gate |
|---|---|---|---|
| R04, R05, R11 · Explicit boat storage | `passage.tsx`, `thought-editor.tsx`, `ink.ts`, encrypted schema 2 and [ADR 0004](adr/0004-set-something-down.md) | `ink.test.ts`, `repository.test.ts`, `passage.test.tsx`, `.maestro/boat.yaml` cover validation, migration, explicit confirmation, retry, reopening and deletion | Physical-device backup and lock behavior |
| R09, R13, R18 · Temporary expression and accessible release | `waiting.tsx`, `passage.tsx`, `PassageView.swift` | `passage.test.tsx`, `.maestro/passages.yaml`, `.maestro/passage-privacy.yaml` (ink and text across background and resume), `.maestro/passages-reduced-motion.yaml` | Physical touch, VoiceOver and app switcher review |
| R19 · Bundled scene copy | `experiences.en.json`, `validate.ts` | Draft 3 structural validation | Expert content review |

## Optional music and practice

R10, R12, R13, R16, R18 · [The Living Score](adr/0023-living-score.md) uses the foreground Soundscape, Score.Stream and Shore. Verify with scripts/verify-score.swift, scripts/verify-other-side.swift, living-score.test.tsx and the soundscape and other-side Maestro flows. Listen for route changes, idle transitions and locked rain on hardware. Measure energy on device.


| Requirement | Implementation | Verification | Remaining gate |
|---|---|---|---|
| R04, R13, R19 · Optional object exercises | `passage.tsx`, `PassageView.swift`, bundled draft 4 | `passage.test.tsx` and `content.test.ts` check the five question sets, skip and direct completion | Content and VoiceOver review |
| R10, R12, R13, R16, R18 · Offline, opt-in sound and touch | `music.tsx`, `music.ts`, `Score.swift`, `Soundscape.swift`, [ADR 0005](adr/0005-optional-music.md) | Music domain and UI tests, `verify-score.swift`, `.maestro/soundscape.yaml` | Physical listening, haptic, interruptions and route-change checks |

R10, R12, R13 · Playback follow-up. The native session checks player startup and media volume. `music.test.tsx` covers pending startup, zero volume, rejection and retry. The soundscape simulator flow checks the speaker state after native confirmation and background reset. Physical listening remains a separate check.

## Notice the moment

| Requirement | Implementation | Verification | Remaining review |
| --- | --- | --- | --- |
| R07, R13, R16 | `slow.tsx`, `worlds.ts`, `world-lake.tsx`, `notice-word.tsx`, `MomentWorld.swift`, `PassageView.swift`, ADR 0022 | `worlds.test.ts`, `slow.test.tsx`, Maestro slow, worlds, worlds-wait, worlds-touch and worlds-reduced-motion | Physical gestures, VoiceOver, largest text and lock/return |
| R10, R12, R18 | Opt-in `music.tsx`, local `Score.swift` and `Soundscape.swift` | `music.test.tsx`, `verify-score.swift` | Listen on device, check interruptions and routing |
| R19 | Bundled invitations and reflection prompts, draft 5 | Structural validation and release rejection | Expert review |

## Unrush 1.0 solo candidate

| Requirement | Implementation | Verification | Still open |
| --- | --- | --- | --- |
| R02, R03 | Home direct cards, one-tap CheckInView, optional alternatives and pre-rating | shell and check-in-perspective tests, solo-store flow | Physical accessibility |
| R08, R09 | DayClose, optional tomorrow editor, FinishView with Exit | enough-finish tests, solo-store flow | Large text and hardware |
| R14, R16 | Production CI export, solo-boundary, inspect-solo, no pilot import | config and solo-release tests, app inspection | Signed device traffic and isolation |
| R19 | check:store, EAS production hook, policy and listing drafts | Draft intentionally blocked | Expert review, final support and operator details |
| R14, R16, R19 | ADR 0007, website static preview, solo screenshots and release drafts | website/check.mjs, local Chrome network and responsive checks | Physical Safari, VoiceOver, operator and support details, final privacy review, free host and owner approval |
| R02, R08, R09, R16 | ADR 0008, Home direct choices, Finish drift and Exit, release scene endings, website headline | shell, enough-finish, passage and sky tests, solo-store simulator flow and website/check.mjs | Physical VoiceOver, motion and owner review |

## The Return

| Requirement | Implementation | Verification | Still open |
| --- | --- | --- | --- |
| R05, R05a, R16 · Voluntary return of kept paper boats | `contracts/domain.ts` (`origin`, `Lake`), `migrations.ts` schema 3, `repository.ts` `lake`, `waiting-room.ts` (`dockBoat`, `sailAgain`, `lightenBoat`), `returned-boat.tsx`, `lake.tsx`, `app/boat/[id].tsx`, `app/home.tsx`, [ADR 0010](adr/0010-the-return.md) | `return.test.ts`, `ui/return.test.tsx`, `passage.test.tsx`, repository lake and schema 2 → 3 tests; route eligibility and reschedule/resume covered in `ui/boat-route.test.tsx`. 27 focused tests also pass in UTC, Pacific/Auckland and Asia/Kolkata. Solo simulator `.maestro/return.yaml` and encrypted header checks passed | Due-time visual review, physical VoiceOver, Reduce Motion, largest text, app-switcher cover over an unfolded boat |
| R09, R11 · Session-only ratings | `finish.tsx`, schema 3 preserves legacy pairs without new writes (ADR 0011), `session.ts` removed | `enough-finish.test.tsx`, schema 2 → 3 repository test | Upgrade on a device holding schema 2 data |
| R12, R19 · Device-only disclosure and copy | Welcome, Settings, Privacy screen, `privacy-draft.md`, `return` block in content draft 8 | `content.test.ts`, structural validation | Expert content review |
| R05a, R16 | [ADR 0012](adr/0012-visible-boat.md), one-minute choice, active Home refresh and generic arrival label | `boat-arrival.test.tsx`, `passage.test.tsx`, `.maestro/return-minute.yaml` | Physical return and accessibility review |
| R05a, R16 | `PassageView.swift`, `lake.tsx`, `returned-boat.tsx` share the folded hull and water animation. Home receives no inscription. | `ui/return.test.tsx` checks scene selection and focus, `ui/boat-art.test.tsx` checks Home wave activation, focus, tap handling and Reduce Motion, `.maestro/boat-water.yaml` checks tap, swipe and Exit, `.maestro/return-minute.yaml` checks the real-time return, `scripts/verify-boat-rest.swift` checks the settled boat and `scripts/inspect-solo.py` checks bundled artwork | Physical power, motion and VoiceOver review |
| R10, R12, R13, R16, R18 | [ADR 0014](adr/0014-the-other-side.md), Home moon, `other-side.tsx`, `RainLake` and `Score.rain` | `verify-other-side.swift` covers tilt rejection, lift, terminal state and rain decay. UI tests cover consent and silent completion. `.maestro/other-side.yaml` covers manual completion and early Exit. | Physical turnover, auto-lock, interruptions, headset removal, switch control and VoiceOver |
| R10, R12, R13, R16, R18 | [ADR 0015](adr/0015-rain-reveal.md) · Native rain duration and lift recovery, wet glass, optional in-memory release | `scripts/verify-other-side.swift` checks upright return after suspension, repeated lock, finite durations and ending audio. UI tests cover options and disposal. `.maestro/other-side.yaml` covers the paper boat. | Physical unlock, listening, haptics and VoiceOver |
| R10, R12, R13, R18 | ADR 0015 · Pause rain taps on inactivity and retain the local switch through Help | `rain-route.test.tsx` checks Help, local opt-out and wet glass on lift. `content.test.ts` requires the length token. | Physical lock, Control Center and haptic resumption |
| R10, R12, R13, R16, R18 | [ADR 0016](adr/0016-lake-release.md), Other Side draft 13 · Visible lake departure with no storage | `lake-release.test.tsx`, `content.test.ts`, `.maestro/other-side.yaml` check selection, inscription, blank return after lock, release timing, reduced motion and gated pulse | Real lift, lock and upright unlock, tactile timing, VoiceOver and content review |
| R10, R12, R13, R16, R18 | [ADR 0017](adr/0017-picker-and-rain.md) · Preserve the covered waiting room across picker inactivity and keep sound optional after rain | `export-resume.test.tsx`, `solo-export.yaml`, `rain-route.test.tsx` and content validation check cancellation, background recovery, haptic failure and duration labels. | Verify hosted failure screenshots and physical late lift with sound enabled and muted. |
| R05, R10, R12, R13, R16, R18 | [ADR 0018](adr/0018-living-shore.md) · Local lake, shoreline, postcard, saved boat alert and widget | `shore.test.ts`, `lake-release.test.tsx`, `passage.test.tsx`, `verify-other-side.swift`, Maestro shore and other-side | Verify device power, sound, optional notifications, widget and hardware shortcut. |
| R10, R12, R13, R16, R18 | Draft 16 · Shoreline entry on setup, bedtime and completion. Local underwater artwork and native light, fish and pebbles. | `lake-release.test.tsx` covers opt-in, access and Back with a draft. `shore.yaml` opens before and after a stone release. | Check physical accessibility, motion and artwork. |
| R10, R12, R13, R16, R18 | [ADR 0019](adr/0019-postcard-preview.md) · Local postcard preview and optional explicit share | `postcard.test.ts`, `content.test.ts`, `lake-release.test.tsx` and `postcard.yaml` cover caption boundaries, scene allowlist and preview. | Review physical-device output, share sheet lifecycle and accessibility. |
| R10, R12, R13, R16, R18 | Draft 18 · Dedicated signature canvas and separate image and MP4 commands | `content.test.ts` checks explicit labels. `postcard.yaml` exercises strokes, undo, signature preview and video. | Check finger drawing and receiving app behavior on iPhone. |
| R10, R12, R13, R16, R18 | Video postcard handwriting after the flip. Reduce Motion shows completed ink. | `verify-card-ink.swift` covers stroke order, distance, dots and the final hold. | Check video timing and Reduce Motion on iPhone. |
| R09, R10, R12, R13, R16, R18 | [ADR 0020](adr/0020-one-lake.md) · Home, five objects, bedtime, Shore and returning boats | `shell.test.tsx`, `passage.test.tsx`, `boat-arrival.test.tsx`, `one-lake.yaml`, `passage-privacy.yaml` | Physical gesture, haptics, large text and VoiceOver review |

## One Lake entrance · draft 19

R02, R03, R05, R05a, R08, R12, R13 and R16 are covered by [ADR 0024](adr/0024-lake-first.md), shell, check-in, enough-finish, lake-release, waiting, passage, return and solo-release tests. The core, solo-controls, other-side and shore Maestro journeys cover the lake and optional planning. See [current evidence and remaining gates](release/lake-first.md).
