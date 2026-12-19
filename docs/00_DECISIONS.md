# Decision register
Status: proposed engineering defaults for owner review, 2026-12-17. Product direction (iOS then web) is user-specified; the details below are recommendations, not previously approved decisions.

| ID | Decision | Rationale / alternative |
|---|---|---|
| D01 | Expo + React Native + TypeScript, Expo Router; one app workspace | Share UI and domain across platforms. Native SwiftUI would offer deeper iOS control but require separate web UI; a web wrapper would weaken native experience. |
| D02 | iOS first; web phase starts after iOS RC acceptance | Validate product before doubling test surface. Minimal public legal/support site allowed earlier. Android out of scope. |
| D03 | Local-only, no account/backend/remote analytics | Lower cost and privacy risk. No cross-device sync. |
| D04 | SQLCipher via expo-sqlite on iOS, key in SecureStore; production dev build, not Expo Go | Sensitive thought content requires encryption; verify native configuration. No fallback to plaintext. |
| D05 | Web uses in-memory repository only, clear on reload/tab close | Avoid claiming browser persistence is equivalently private; explicit local persistence and sync deferred. |
| D06 | Core four experiences + routing check-in + help/settings | No live social or generic breathing library. Quiet Together later. |
| D07 | US English adults 18+, wellness only, initial US market | Reduce legal/content scope; no age verification or collecting DOB; review accessibility and legal obligations before release. |
| D08 | No telemetry in MVP; optional local before/after ratings | Validate by consented pilot, not surveillance. |
| D09 | Free MVP; monetization deferred | No payment infrastructure until evidence of value. |
| D10 | Staging/production isolated bundle IDs, EAS environments, web origins | Local development uses dev profile; production releases manual owner approval. |
| D11 | Working brand Unrush, proposed bundle `com.unrush.app` | Availability and trademark not checked; substitute owner-approved reverse-DNS ID before signing. |
| D12 | No notifications in MVP; revisit is an in-app date, not a reminder | Reduce permissions and pressure; revisit UI never implies a notification was scheduled. |
| D13 | iOS minimum target 17.0 if selected SDK supports it; support newer SDK floor if needed with owner notice | Proposed baseline, verify against chosen SDK and Apple requirements before pinning. |
| D14 | No persisted perspective text; waiting-room notes and optional paired session ratings only | Data minimization. Closure can create a waiting thought only by explicit choice. |
| D15 | The Return: kept paper boats may return to the Home lake after their time, only when the user opens the app; ratings are no longer persisted | Owner decision 2026-12-19, [ADR 0010](adr/0010-the-return.md). Supersedes the paired-rating part of D14. |

## Owner inputs before public release
Legal entity and contact, final brand and bundle ID, Apple Developer membership and signing access, Expo project owner, domains, approved privacy/support URLs, target storefronts, reviewer for psychology content, accessibility review and release approval. Do not block local scaffolding on these. Do not purchase or register anything automatically.
