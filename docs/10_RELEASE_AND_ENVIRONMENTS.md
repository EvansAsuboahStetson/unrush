# Build, environments and operational readiness

## Environment table
| | Development | Staging | Production |
|---|---|---|---|
| EAS profile / environment | development | preview | production |
| Proposed iOS bundle ID | com.unrush.app.dev | com.unrush.app.staging | com.unrush.app |
| Visible name | Unrush Dev | Unrush Staging | Unrush |
| Data | separate sandbox | separate sandbox | separate sandbox |
| Distribution | simulator / registered device development build | internal build or separate TestFlight app | TestFlight RC then App Store with approval |
| Web | localhost | staging.<owner-domain> | <owner-domain> |
| Release action | local | manual/approved staging | protected manual owner gate |

Use `app.config.ts` validated `APP_VARIANT` (`development|staging|production`), explicit environment in each EAS profile. Fail build on missing/invalid variant; never default production. Example configuration in `contracts/eas.example.json` (adapt verified EAS schema, actual bundle IDs, project owner). No secret in EXPO_PUBLIC variables. Initial app no runtime secrets; build signing credentials stay in approved Apple/EAS accounts, never repo. `.env.example` only non-secret values. EAS Update/OTA disabled in MVP; binary releases only. If later enabled require channels/runtime versions and environment checks.

## Setup instructions for agent
1. Audit current Node/npm and OS; choose compatible stable Expo SDK, create scaffold `npx create-expo-app@latest` in temp or intended empty repo without overwriting specs; pin actual version and lockfile, use `npx expo install` for native modules. Document Node LTS in `.nvmrc` and package engines. Do not use Expo Go to validate SQLCipher. Verify Xcode and Apple SDK floors per current store rules.
2. Local commands to support: `npm ci`, `npm run ios` (simulator, macOS/Xcode), `npm run start` (development client), `npm run lint`, `npm run typecheck`, `npm run test:ci`, `npm run validate:content`. Provide `npm run web` and `npm run build:web` in phase 2, not phase 1. `npx expo prebuild --clean` only in clean generated-native workflow; do not overwrite manual native changes. Native changes via tested config plugin or tracked native files, choose one and document.
3. CI PR: locked install, lint, tsc, unit/component and content validation; protected main required checks. Native build/manual E2E job on macOS or approved EAS infrastructure; no credentials in fork PR. Use staged release notes and version/build increment.
4. When owner authorizes signing, use `eas build --platform ios --profile development` / `preview`; actual release `eas build --platform ios --profile production`. Separate production TestFlight candidate is required before store submission. `eas submit --platform ios --profile production` only with explicit authorization and validated credentials, verify selected build. No automatic submit or public release. Use EAS CLI version pinned/recorded in repo.
5. App Store Connect: owner-approved branding, bundle ID, Apple membership, listing/screenshots with synthetic data, privacy policy/support public HTTPS pages, privacy labels, age rating questionnaire (target 18+ audience does not guarantee Apple rating), export compliance assessment for SQLCipher/encryption, accessibility and review notes. Explain no account; note all flows offline. Check current App Store guidelines/SDK requirements. TestFlight external distribution requires appropriate review/approval. No subscriptions in MVP.
6. Web phase: static export `npx expo export --platform web`, output `dist/`; host on static HTTPS provider (proposed Cloudflare Pages or equivalent, owner approval). Separate staging/prod origins, review CSP, HSTS after HTTPS validation, Referrer-Policy no-referrer, X-Content-Type-Options nosniff, Permissions-Policy restrictive, no tracking. Configure static routing for pages and 404, no private data in HTML. Set staging noindex (not access control; restrict access when necessary). Deploy only after approved staging checks. Roll back by restoring prior verified build, never weaken security.

## Operations and cost
No backend/database server, AI or analytics in MVP; infrastructure cost limited to developer membership, build/signing service and static hosting/domain when authorized. Actual prices/quotas and memberships depend on selected services; verify before purchase. Owner selects providers and budget. Monitor only aggregate hosting uptime/status and sanitized build errors; no personal notes. Security incident: stop distribution, assess scope, document affected versions, contact owner and legal as appropriate, patch and verify before re-release. No promise of remote wipe.

References: [EAS build](https://docs.expo.dev/build/), [EAS environments](https://docs.expo.dev/eas/environment-variables/), [iOS production](https://docs.expo.dev/tutorial/eas/ios-production-build/), [Apple review guidelines](https://developer.apple.com/app-store/review/guidelines/), [Apple review information](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/).
