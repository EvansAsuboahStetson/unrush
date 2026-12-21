# Product requirements | iOS 1.0 then Web 1.0

## Problem and audience
People with busy days often experience subjective time pressure, intrusive unfinished tasks or difficulty leaving work mentally. Unrush provides a brief intentional interruption, then sends them back to real life. Initial audience: adults 18+ (working professionals and university students), English, United States. Not for emergency response, diagnosis or treatment. No claim that a short app interaction resolves structural stressors.

## Core loop
Open -> optionally identify state and rate felt rush -> receive one suggested experience (or choose any) -> take an optional action -> finish or leave -> optional post-rating only if pre-rating was supplied -> quiet exit. No recommendation is a clinical assessment. No session is required to save a thought or close the app.

## Requirements (P0 release blockers unless noted)
| ID | Requirement / acceptance rule |
|---|---|
| R01 | First launch: concise welcome, 18+ self-attestation, wellness boundary and local storage disclosure; no registration or permissions. Decline attestation leads to informational exit screen, no data stored. Returning user sees Home directly. |
| R02 | One-tap Home lake with optional sound and button alternatives. Keep Notice and Perspective next, then objects, optional check-in and The Shore. No feed, streak or forced prompt. |
| R03 | Check-in: select exactly one state (`rushed`, `overthinking`, `upset`, `drained`, `disconnected`, `unsure`) or skip; optional 0–10 felt-rush rating. Recommendation uses mapping in contracts; show reason and allow change. No free text here. |
| R04 | The Shore: add a trimmed 1–1000-character thought and choose Later today, Tomorrow, Pick date/time, or No date. For a dated entry require a future instant on save; offer optional next step (max 300). Show explicit local-save disclosure. Cancel never saves. |
| R05 | The Shore list: open thoughts sorted due first ascending, undated last, then creation time; overdue labeled `Ready to revisit`, never urgent red. Edit, reschedule, mark handled, reopen, delete. Handled entries hidden by default but accessible. Delete individual entry after confirmation. A date alone never schedules a notification. A kept paper boat with a date may return to the Home lake after that time, while Home is open or when the user returns; see R05a. |
| R05a | The Return: Home shows at most one returned paper boat (earliest first) as a labelled button, or a faint, hidden-from-assistive-tech light while dated boats are out. No thought text, count, badge, color urgency or automatic notification. Opening unfolds the thought and asks “What would you like to do with this now?”: ready to handle it (open, undated, optional next step), need more time (new future time), doesn't feel as heavy (handled), let it go (delete only after a separate confirmation). Leaving changes nothing. Each choice has a Reduce Motion alternative. |
| R06 | Perspective: select friend / observer / future self / name-based self-talk; 25 bundled questions per perspective (100 total), one at a time; swipe or use Previous / Another question to navigate the finite bank; change perspective or finish at any point. Optional text stays in memory only; no advice generation; discard on exit and background. User may choose a neutral grounding activity instead. |
| R07 | Life in Slow Motion: choose one of at least six real-world invitations, 1/3/5 minutes (default 1), or untimed. Timer can start/pause/resume/end early; recompute elapsed from clock, allow device lock, never require eyes closed or phone use while driving. On return after expiry show gentle completion, no repeated alert. |
| R08 | Put the day down uses the same rain lake. Offer Plan for tomorrow behind options and explicit Save for tomorrow using R04 validation. Always allow finishing without writing. |
| R09 | Ending: `A moment for yourself.` If pre-rating exists, optional post-rating same wording/scale, kept only for the moment and never saved (ADR 0010); no score shown. Home or close app allowed. |
| R10 | All core flows work offline after install/load. In-app Help accessible from Home, each experience and Settings; see safety file. |
| R11 | iOS encrypted persistence for thoughts/settings; schema migrations, atomic writes, no sensitive logs; recovery on lock/key errors without plaintext fallback. |
| R12 | Settings: storage disclosure, privacy policy, help, accessibility follows system, reduce motion override, delete all local data after confirmation. Reset onboarding. No accounts and no sync. |
| R13 | Accessibility: VoiceOver labels, logical focus, Dynamic Type up to max accessibility size without clipped controls, 44pt targets, sufficient contrast, Reduce Motion and no color-only state; web WCAG 2.2 AA target. |
| R14 | Staging/prod iOS app IDs and data isolated; stage distinct name/icon marker; secrets server/build-only; no production publishing without approval. |
| R15 | Web phase: same core flow using shared domain/content; all private records session-only in memory; refresh or close clears them; disclosure before entry, do not use localStorage/IndexedDB/sessionStorage for private records; separate origins; responsive keyboard and screen reader behavior. |
| R16 | No app telemetry, tracking, remote content, ads, AI, subscriptions, authentication, push notifications or social rooms in MVP. ADR 0018 permits only a separately requested generic local alert for a dated boat. Do not ask for health, location, contacts or microphone permission. |
| R17 | If persistence fails show calm non-sensitive error and retry/cancel; do not claim saved; destructive wipe failures must be surfaced and retried. |
| R18 | Private content hidden when app backgrounds (iOS app-switcher cover; verify on device), perspective draft discarded; native storage protection and backup exclusion verified; web hidden-tab behavior documented, not represented as secure against screenshots/extensions. |
| R19 | Bundled versioned content with evidence IDs and expert review gate; no diagnostic claims; settings show version and support info. |
| R20 | Launch gates: test evidence, no P0/P1 unresolved security/safety/accessibility issues, actual privacy labels and policy, owner approval, reviewed copy. Web begins only after iOS RC gate. |

## Exclusions
Quiet Together, shared accounts, cross-device sync, push reminders, continuous sensing, HealthKit, payments, AI coach, streaks, social graphs, Android, adaptive clinical assessments. No medical treatment claims. Public legal/support pages are informational, not the web app.

## Non-functional targets
Warm Home usable within 1 second and cold within 3 seconds on representative supported iPhone in release build (measure, report hardware; target not guarantee). Standard interactions respond within 150 ms excluding disk; no blocked UI on data load. 1000 thoughts and 1000 pairs without truncation; pagination 50 items. App must function with no network and no permissions. Time formats locale-aware, storage UTC. English first with strings centralized. No forced timers; handle time-zone and date changes explicitly. App Store requirements verified at release.
