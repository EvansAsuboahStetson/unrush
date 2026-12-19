# Unrush iOS release candidate

**Unrush 1.0 is blocked for distribution.** The solo branch starts at f030b89. This is an offline iPhone release candidate for synthetic testing. The private development app on the attached phone remains a separate pilot. Its installation and test results do not validate this candidate.

## Solo 1.0 · December 18, 2026

- Production identity `com.unrush.app`, version 1.0.0 (1). No exact matching local provisioning profile was found. No signing registration, TestFlight upload, store submission or hosting change was made.
- 83 host tests in 19 suites passed, including isolated migration, interrupted wipe, explicit rating consent, optional planning, variant mapping and pilot exclusion. Typecheck, lint, Prettier and structural validation passed. The standalone Swift checks verified 6 worlds, timers, still frames, touch, 12 soundscapes, 6 world mixes, 6 touch sounds, 5 releases and 10 drawing tones.
- `npm run check:store` deliberately fails on the unapproved content, draft version and privacy policy, missing operator, support email, public URLs and effective date. Check [the listing](app-store.md), [support](support-draft.md) and [policy](privacy-draft.md) before publication. Populate [store details](store-details.json) and update in-app Help and Privacy together. Verify the live URLs and all representations against the final signed build.
- Export a printable review sheet with `python3 scripts/review-copy.py > /tmp/unrush-review.html`. Have a qualified reviewer review the exact canonical content and record its hash and scope. Do not set approved solely to enable a build.
- Xcode built the Release simulator app and an unsigned generic iOS archive from the solo app sources at 412650b. Both passed `scripts/inspect-solo.py` with 11 privacy manifests, OTA disabled, no declared tracking or collected data, no usage descriptions and no detected pilot markers. These inspections cannot verify network traffic.
- The iPhone 17 Pro simulator completed all four journeys without typing or saving. Eight opaque 1206 × 2622 PNGs were captured. The 17 Pro Max simulator verified the on/off music control, optional tomorrow editor, reduced-motion untimed world and Exit. An unkeyed SQLite read of its initialized encrypted database failed as expected. Canceling deletion, confirming deletion and relaunch to Welcome passed on that synthetic installation. The reruns used a startup wait and selected the closing button separately from its same-named heading.
- Physical-device privacy, accessibility, audio routing, network capture, performance, region, export, distribution signing and owner sign-off remain open. Earlier evidence below applies to older development builds.

## Historical development evidence

### Local verification

- Environment: macOS 27.2.1, Xcode 27.2 (27B52), iOS SDK 27.2, iOS 27.2 Simulator, Apple Git 2.54.0, Node 24.24.0, npm 11.11.0, Expo 58.1.4, TypeScript 6.0.3, CocoaPods 1.16.2 with Ruby 4.0.6. Maestro 2.14.0 ran locally with Temurin Java 21.0.13.1.
- `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:ci`, and `npm run validate:content` were exercised locally. Expo Doctor passed 20/20.
- `xcodebuild` produced the unsigned Debug iOS Simulator app including the native UnrushPrivacy module. It uses Metro. The development bundle ID is `com.unrush.app.dev`.
- npm audit reported 1 low, 22 moderate, 0 high and 0 critical advisories in the full lockfile. Omitting dev dependencies reported 20 moderate and 0 high or critical. The audit includes transitive tooling. Review shipped reachability and update compatible versions before signing off on supply-chain risk.
- The US Help numbers and link were compared with [911.gov](https://www.911.gov/calling-911/) and the [988 Lifeline](https://988lifeline.org/). Content review and operator/support approval remain outstanding.
- After the owner reauthenticated Xcode and authorized development provisioning, Xcode created a development profile for `com.unrush.app.dev` and the attached iPhone 17 Pro (iOS 27.2.1). A signed build verified locally, installed over USB, and launched after on-device trust was established. The development app’s private database directory contained an initialized 28 KB database.
- The automatic permission review rejected copying the entire iPhone database because the store might contain private records. No iPhone database or key was exported. The unkeyed file-read test was performed on the synthetic simulator database.
- No TestFlight distribution, store submission, public deployment, paid resource or web implementation occurred.

The functional baseline simulator flows completed onboarding, check-in, Perspective, Enough without writing, Waiting Room create/restart/handle/reopen/delete, slow timer pause/resume/early end, and confirmed wipe with relaunch. The redesigned app passed all four embedded-bundle simulator smoke flows. The final development build was signed, installed, and launched on the iPhone. See [native checks](evidence/native-checks.txt), [host checks](evidence/host-checks.txt), and [contrast measurements](evidence/contrast.txt).

## Physical-device privacy evidence

The development build was tested on the connected iPhone 17 Pro without copying its database. A temporary, read-only native diagnostic reported that unkeyed SQLite rejected the database schema, Complete file protection and backup exclusion were set on the private directories and database, and the Keychain item had the When Unlocked, This Device Only accessibility class. There were no sidecar files in that sample. The normal signed app was restored and launched afterward. Live lock behavior, backup contents, app-switcher masking and confirmed wipe are separate checks.

The signed development bundle contained 11 privacy manifests. Each declared tracking disabled and listed zero tracking domains and zero collected data types. Its Info.plist contained no permission usage-description keys. This inventory does not establish network behavior or final App Store privacy disclosures. See [physical device evidence](evidence/physical-device-privacy-accessibility.md).

## Physical device checks pending

Reconnect the phone and refresh the account in Xcode → Settings → Accounts. In the generated `ios/UnrushDev.xcworkspace`, select UnrushDev and the attached phone. Under the app target’s Signing & Capabilities, select the authorized team and enable automatic signing for the development bundle ID only. If Xcode asks to register the device or create a development profile, the current owner authorization covers that development-only action. Run the Release scheme configuration with the development bundle ID to test with an embedded bundle. Record the installed build and run the checklist below using synthetic data.

Use a signed, release-like staging build only after owner authorization. Record app version/build, source SHA, device model and iOS version. Run each item on the oldest and newest supported iOS versions available.

1. Fresh install with airplane mode on. Decline adult assent and relaunch. Verify Welcome and Help still work and that declining created no private database. Accept, terminate, reopen and confirm Home. Try direct paths before and after assent.
2. Save a synthetic thought with a unique marker. Test each date option, past or DST-affected times, edit of an unchanged overdue date, handled and reopen, cancel and destructive confirmation. Verify restart persistence and one record after repeat taps. Choose an optional before rating of 0 and an after rating of 10, confirm neutral completion and that no rating is saved. Check backgrounding Perspective clears the reflection.
3. Extend the verified storage checks to live locking, actual backup behavior, and sidecar protection when sidecars are present. Use an isolated synthetic harness for corrupt, missing and wrong key states. Confirm retry after unlock and preservation of ciphertext until a confirmed reset.
4. Enter a synthetic note and background to the app switcher before saving. Verify both the keyboard and private text are obscured. Foreground and confirm the draft cleared. Repeat in the detail and list screens, on device lock, and during an active timer. Confirm a timed moment can finish across lock and the completion appears once.
5. Create synthetic data, cancel wipe, verify records persist. Confirm wipe, then inspect the container and secure-storage verification output for absence of the database, sidecars and key. Relaunch to Welcome. In a separate fault-injection build interrupt wipe after marker creation and simulate deletion failure. Verify retry after restart and no access to old data. Verify reinstall with an orphaned Keychain entry does not restore prior data.
6. With VoiceOver and maximum accessibility text size in both color modes, check focus order and restoration, readable controls, selected states, date-entry errors and 44pt hit areas. Repeat with System Reduce Motion and the app override. Confirm the timer announces discrete state changes without reading every tick. Measure and record contrast of actual interface states. Test screen resizing on supported hardware.
7. Install approved staging and production candidates side by side. Verify names and icons, bundle IDs and expected sandbox/Keychain separation with different synthetic fixture data. Verify OTA is disabled and confirm manifest and permissions of the actual signed binary.
8. Use a device network capture for cold start, each main flow, restart and deletion. Verify no runtime user data leaves the app and no third-party endpoints are contacted by the core flows. Inspect binary privacy manifests and classify required-reason APIs. Review SDK licenses and audit findings. Use synthetic notes only and sanitize evidence.
9. Measure cold/warm Home startup with the release configuration on representative hardware using the plan's timing targets. Repeat with 1,000 synthetic thoughts and 1,000 pairs, and check local responses, pagination and disk failure behavior.

## Owner decisions before release

Approve final branding, bundle IDs, legal operator, contact details, privacy/support URLs and content version/hash with a qualified reviewer. Finalize privacy labels from the binary/network audit, age rating, export compliance for SQLCipher, signed-build access, and distribution approval. Attach actual device results and resolve all P0/P1 defects. Approve the iOS candidate and separately authorize the web phase.

For a failed development candidate, stop distribution, preserve the evidence and rebuild the last verified source/lockfile in a clean checkout. Review schema compatibility before installing any older binary over existing data. No remote wipe is available.

## Notice the moment release checks

The six worlds still need hands-on checking with VoiceOver, largest text, system Reduce Motion, offline launch, lock and return, pinch, multi-orb harmony and audio routes on hardware. Confirm the dark orb silences playback. Review the six bundled prompts before release. Developer installation and generated audio checks do not establish these results.
