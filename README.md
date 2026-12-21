# Unrush iOS

A local-first iOS wellness app with Waiting Room, Perspective, Life in Slow Motion, and Enough. Use synthetic data for development and verification. The native interface uses an offline landscape, editorial typography, and Reduce Motion-aware transitions. The iOS release is gated on physical-device, content, legal and owner review. The web phase is held at the plan. See it differently opens one of 100 bundled questions (25 per perspective) at a time, with an atmospheric landscape, a horizontal swipe, Previous / Another question, and a motion-free path when Reduce Motion is enabled. The bundled sky and moon artwork is based on a fictional lake scene. The app has no runtime image-generation or network dependency. Finish works without writing or saving, and a fixed Exit is available throughout. “Write for a moment” opens a separate editor whose draft exists only in memory and clears when discarded, when leaving the exercise, or when backgrounded.

## Unrush 1.0 · offline candidate

Branch `codex/unrush-1-0` starts at `codex/notice-worlds` (f030b89). Quiet Together and the Railway client remain on the private development branch `codex/eclipse-duet`. Keep the private pilot installed as Unrush Dev. Never install a solo development build over a tester’s pilot. The solo production bundle is `com.unrush.app`.

### One Lake · iPhone preview

On `codex/one-lake`, Home follows local time. Change sky switches between night and the current daylight scene (dusk at night) until the next time period. Tap **Set something down** or **Put the day down** and select a stone, knot, rain, lantern or boat. Write and Draw are optional. Done returns to the selector with the temporary draft. Only the paper boat offers explicit storage. To use the native face-down exercise or the separate tomorrow planner, start with **Just the rain** or **Close my day** before adding a draft. At night, Plan for tomorrow in the selector prepares the paper boat editor.

The Shore opens saved items through My waiting room. Swipe down to dive, then up to surface, or use the labelled buttons. Use the buttons with large type or a short display. Only a due boat replaces the main Home invitation. Shoreline pebbles use the existing opt-in local setting. Reduce Motion uses a still constellation. See [ADR 0020](docs/adr/0020-one-lake.md).

One Lake verification on the isolated iOS 27.2 Release simulator passed the lake walkthrough and draft privacy flows with synthetic data. To repeat, run `maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/one-lake.yaml` against `com.unrush.app`. For the privacy flow, use the same temporary bundle substitution as CI.

```sh
flows=$(mktemp -d)
sed 's/^appId: com\.unrush\.app\.dev$/appId: com.unrush.app/' .maestro/passage-privacy.yaml > "$flows/privacy.yaml"
maestro test --udid "$UNRUSH_SIMULATOR_ID" "$flows/privacy.yaml"
```

The encrypted storage check, 154 Jest tests and syntax checks for all 28 Maestro flows passed. The signed solo Release build installed on iPhone. Physical gesture, audio and haptic checks and the full Maestro run remain pending.

The grounding worlds, perspective carousel and check-in remain available. “I need a moment” accepts one mood tap or Skip check-in. The next screen explains one suggestion. Choose another experience reveals the other three and Add a rating reveals the optional scale. Going back discards the selection and rating. Close my day requires no editor. Plan for tomorrow opens the editor when private storage is available. The four solo experiences, 100 questions, five release objects, six worlds, local sky, music, drawing sounds and haptics remain available.

### Export saved thoughts

Open The Shore → My waiting room and choose **Export all thoughts** or open a saved item and choose **Export this thought**. Save or discard pending edits first. Read the disclosure and tap **Choose folder**. In Files, browse to a folder and confirm with **Open**. Choose **On My iPhone** for a local copy. An exported file is unencrypted. A cloud or shared folder may make it accessible elsewhere. Deletion in Unrush never removes these copies.

The UTF-8 JSON document has `version: 1` and a `thoughts` array. Each entry has text, nextStep, status, origin, createdAt, updatedAt, handledAt, revisitAt and drawing. Dates are ISO timestamps or null. A drawing is null or an array of strokes with [x, y] coordinates from 0 to 1000. Export reads one saved record or a consistent snapshot of every open and handled item in creation order. It omits IDs, unsaved drafts, ratings and settings. No import or synchronization is provided. The document is assembled in memory. Large collections may require substantial memory.

### iOS continuous integration

Opening, reopening or updating a pull request runs the full suite once. Pushes to `main` and tags also run it. For a standalone branch, use **Actions → iOS checks → Run workflow** and select the branch. A push to a feature branch alone no longer starts a second suite.

The simulator log prints each flow’s result and elapsed seconds. The GitHub job summary lists the slowest flows first. Time includes the fresh install, Maestro, any storage check and uninstall. A failed Maestro flow still allows later flows to run and fails the job. Run `bash scripts/test-ios-ci.sh` for a local simulation of timing and failure handling.

The Linux checks precede a macOS 26 simulator job. The job installs CocoaPods 1.16.2 and checksum-verified Maestro 2.14.0 with Java 21. It generates the production project, builds a Release simulator app with ad hoc signing and runs the solo inspector. The script creates and removes its own iPhone 17 Pro simulator. Each YAML journey uses a fresh app install. Copies of legacy solo flows are retargeted from the Dev ID to the inspected solo binary. No physical device, distribution signing or App Store upload is involved. On failure, Actions keeps synthetic Maestro PNG screenshots for three days. Raw device logs, databases and exported files are excluded. Hosted runner usage depends on the repository’s Actions plan.

To run the complete suite on macOS with Xcode, an iOS runtime and the tools above, start from a disposable checkout without an ios directory.

```sh
export APP_VARIANT=production EXPO_NO_TELEMETRY=1
npm ci
npx --no-install expo prebuild --platform ios --no-install
(cd ios && pod _1.16.2_ install)
bash scripts/ios-ci.sh
```

For this change, host typechecking, lint, formatting, draft 9 validation and 117 tests in both New York and Auckland passed. The Release simulator built locally. The export flow passed on the simulator, including cancellation in Files and deletion of the original. A synthetic JSON file was verified in On My iPhone and the database passed its encrypted-header check. Maestro syntax checks covered all 24 flows. The first complete hosted run and physical Files checks remain open. See [CHANGELOG](CHANGELOG.md) and [LICENSE](LICENSE).

### Reproduce the candidate

Use a clean checkout without a previously generated `ios/` directory. Use Node 24.24.0, npm 11.11.0, CocoaPods 1.16.2 and Xcode 27.2. Set `UNRUSH_SIMULATOR_ID` to a booted, isolated iPhone simulator identifier. These commands build local review artifacts only.

```sh
export APP_VARIANT=production EXPO_NO_TELEMETRY=1
npm ci
npm run typecheck && npm run lint && npm run format:check
npm run validate:content && npm run test:ci
npx --no-install expo prebuild --platform ios --no-install
(cd ios && pod install --no-repo-update)
out="$(mktemp -d)"
xcodebuild -workspace ios/Unrush.xcworkspace -scheme Unrush -configuration Release \
  -destination "id=$UNRUSH_SIMULATOR_ID" -derivedDataPath "$out/build" CODE_SIGN_IDENTITY=- build
app="$out/build/Build/Products/Release-iphonesimulator/Unrush.app"
python3 scripts/inspect-solo.py "$app"
xcrun simctl install "$UNRUSH_SIMULATOR_ID" "$app"
maestro test --udid "$UNRUSH_SIMULATOR_ID" --test-output-dir "$out/screens" .maestro/solo-store.yaml
xcodebuild -workspace ios/Unrush.xcworkspace -scheme Unrush -configuration Release \
  -destination 'generic/platform=iOS' -archivePath "$out/Unrush.xcarchive" CODE_SIGNING_ALLOWED=NO archive
python3 scripts/inspect-solo.py "$out/Unrush.xcarchive"
```

The December 18 solo candidate passed 83 host tests, native world and audio checks, both simulator journeys, encrypted-header and reset checks, and inspection of the simulator app and unsigned device archive. See the release record for limitations. Run `.maestro/solo-controls.yaml` on a separate fresh simulator with the same production app. For the storage check use `sh scripts/check-simulator-storage.sh "$UNRUSH_SIMULATOR_ID" com.unrush.app` after assent. Run deletion checks only on a disposable synthetic installation.

Run `npm run check:solo` for source isolation. Run `npm run check:store` before distribution. The production EAS post-install hook runs the latter automatically. The draft is expected to fail this gate. Complete [store details](docs/release/store-details.json), finish the in-app policy and Help contact, and obtain expert review for the exact content. A passing automated check cannot establish privacy, legal approval or authorization to submit. See [the release record](docs/release/ios-rc.md), [listing](docs/release/app-store.md), [privacy draft](docs/release/privacy-draft.md) and [support draft](docs/release/support-draft.md).

## Notice the moment

Choose a medallion or swipe, then tap Begin. Untimed is the default. Timer offers 1, 3 or 5 minutes. After 2.7 seconds without touch the controls fade, leaving Exit and Done. Over the next 5.8 seconds the scene fills in. Touching brings the controls back and pauses growth without reversing it. Pause, reflection and VoiceOver keep controls visible. The bundled transparent layers come from the World Waits Figma package.

Turn the phone face down during a moment, or choose Try face down. Foreground accelerometer samples stay in the native view. Only a change of posture reaches the screen. Lift the phone or use Lift phone. Music is optional and follows the existing foreground-only audio rules, including suspension on lock. A completed timer still respects the haptic preference.

Done or timer completion offers one optional word. Choose a suggestion, type one word (up to 16 code points), or Skip. A temporary glyph mask falls into the lake. Reduce Motion shows the word without movement. The word clears when leaving, opening Help or interrupting the app. Only the world index passes through memory to Home for six seconds of decoration. A returning boat takes priority. A pre-existing rating goes through Finish first.

| World | Bloom | Home trace |
| --- | --- | --- |
| A universe in a cup | Steam becomes a galaxy | Star |
| The sky beneath you | Clouds part around the moon | Cloud |
| The garden of touch | Flowers open | Petal |
| The invisible orchestra | Orbs give way to fireflies | Firefly |
| Catching sunlight | Light spreads through a prism | Gold on the water |
| The world that waits | Stars appear on the lake | Ripple |

Every scene has a labeled button. Reduce Motion replaces continuous movement with still artwork, direct touch feedback and a readable timer. Music starts off. Tap the speaker to hear a local arrangement for the current world, time of day and atmosphere. Touch adds notes. No microphone, network or account is needed. After a native change, run `(cd ios && pod install --no-repo-update)` and rebuild.

On `codex/worlds-wait`, the Release build passed formatting, lint, strict typechecking, content validation and 173 tests with `npm run test:ci -- --testTimeout=30000`. On the isolated iOS 27.2 simulator, run `maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/worlds-wait.yaml` against the signed simulator variant (`com.unrush.app`). This walkthrough passed the garden, manual face-down, lift, quiet controls, Blue and Home path. The signed solo build installed on iPhone. Still pending are physical rotation, audio and haptics, VoiceOver, largest text, all-world device review and the complete Maestro suite.

## Set something down

From Home or check-in, pick Stone, Knot, Rain, Lantern or Paper boat. Write and Draw are optional and can be combined. Use a gesture or the equivalent button. The release returns directly to Home without asking for a rating. The system and in-app motion settings both skip animation. Exit and backgrounding discard unsaved work.

A boat can always sail without saving. To keep words or a drawing, choose **Keep in Waiting Room**, review the contents and optional revisit time, then **Save thought**. A drawing alone appears as “Drawing”. The original is shown on its Waiting Room detail screen. Sketches are viewable there and removed with their thought. The editor can change the text and date. A sketch is limited to 64 strokes and 1,200 points. The artwork shows a short inscription while the confirmation editor shows the full text. See [ADR 0004](docs/adr/0004-set-something-down.md) for the encrypted schema upgrade.

The artwork uses UIKit and Core Graphics in the local Expo module. After updating this native module, run `(cd ios && pod install --no-repo-update)` and rebuild the app. A JavaScript refresh alone cannot register the new view.

## The Return

A kept paper boat can come back. Keeping a boat preselects Tomorrow. Select In 1 minute for a short return starting at Save thought. Custom dates and No date remain available. While Home is visible with a future boat, it rechecks every five seconds until a boat arrives. Returning to Home also checks immediately. Look for “A paper boat came back” below the moon. There is no notification, badge, count or overdue label, and Home never shows the boat's words or drawing. While dated boats are still out, only a faint light shows. Tap the boat, or leave it alone.

Opening it unfolds the original thought and asks “What would you like to do with this now?”:

- **I'm ready to handle it** brings it ashore into My waiting room, without a date and with an optional next step.
- **I need more time** sails it back out to Later today, Tomorrow or a picked time.
- **It doesn't feel as heavy anymore** keeps it under Handled.
- **Let it go** deletes it only after a separate confirmation.

One boat appears at a time. Reduce Motion skips the voyage animation. Ratings are no longer saved; earlier encrypted pairs remain until Delete all local data. Home reads only a boat ID and a flag for future boats. See [ADR 0011](docs/adr/0011-return-eligibility.md).

The revised build passed lint, formatting, strict typecheck, draft 8 content validation, 107 Jest tests across 23 suites, website checks, the Xcode Release simulator build and solo binary inspection. The following focused tests cover returning boats, backgrounding after rescheduling, migration and deletion. Run these from the repository root with Node 24.24.0.

```sh
for zone in UTC Pacific/Auckland Asia/Kolkata; do
  TZ="$zone" node_modules/.bin/jest --ci --runInBand --runTestsByPath __tests__/domain/return.test.ts __tests__/ui/return.test.tsx __tests__/ui/boat-route.test.tsx __tests__/repository/repository.test.ts
done
maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/return.yaml
maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/return-minute.yaml
maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/boat-water.yaml
```

The native paper boat in `PassageView.swift` projects the folds, turns with the swell and draws its reflection in separate wave bands. The boat picker, release scene and opened boat use a bundled dusk lake (`assets/boat-lake.jpg`). The native renderer uses `assets/washi.jpg` on the projected paper faces in bundled builds, with shaded folds as a fallback when running from Metro. Both images are original AI-generated art assets created during development. The app generates no images and requires no network for this scene. Home keeps the saved contents hidden behind a generic arrival label. Reduce Motion places the boat at rest. Rebuild the iOS app after changing the renderer. The Release simulator passed the one-minute return flow. After centering the reflection, the rebuilt simulator passed Set something down → Paper boat → Sail without saving → Exit with no input.

The focused boat scene, opened boat and returning boat on Home share a Metal lake in bundled builds. Five travelling waves drive the water normals, reflected light and the boat’s vertical position and tilt. Taps in the release scene disturb the water. A horizontal swipe sails without saving. The shader uses the bundled lake texture, display dimensions, scene mode, time, wave parameters, hull position, scale, wake strength and up to four transient touch impulses. It runs locally. The still lake stays visible with Reduce Motion or without Metal. On Home, a soft-edged patch of moving water blends into the time-of-day lake only while a returned boat is present. The wake follows the boat toward shore. After eight seconds the water and hull slow together. At twelve seconds their redraw timer stops. The sky has its own animation lifecycle. Tap anywhere on the boat or its caption to open it. The Home water revision passed 110 tests across 24 suites, lint, formatting, strict typecheck and content validation. The Release simulator verified one-minute arrival, hidden contents, tap to open, Exit, relaunch and confirmed deletion. The preceding release-scene water build launched on the physical iPhone. Home water still needs physical review.

Use an isolated simulator with the solo app and synthetic data. The iOS export, simulator encrypted-header check and Maestro flow passed on the solo build. The flow verifies Tomorrow selection, saving, relaunch without disclosure, and confirmed deletion before the return time. The one-minute simulator flow passed with a real clock, including arrival on an open Home screen, privacy before tapping, Exit, relaunch and confirmed deletion. The due-time path, VoiceOver, motion settings, large text and app-switcher privacy still need physical review.

### Boat size and idle checks

Run `APP_VARIANT=production EXPO_NO_TELEMETRY=1 npx --no-install expo export --platform ios --output-dir "$(mktemp -d)"` from the repository root. On the same local toolchain, the iOS export changed from 8,634,546 to 4,601,959 bytes with the JPEG lake and 768-pixel paper texture. This measures export files, not an App Store download. Use a clean build product after changing asset extensions. The solo inspector checks for missing JPEGs and stale PNGs.

With a synthetic returned boat at default text size on the solo simulator, wait at least 14 seconds after arrival, then run the following without touching Home.

```sh
captures="$(mktemp -d)"
xcrun simctl io "$UNRUSH_SIMULATOR_ID" screenshot "$captures/a.png"
sleep 4
xcrun simctl io "$UNRUSH_SIMULATOR_ID" screenshot "$captures/b.png"
swift scripts/verify-boat-rest.swift "$captures/a.png" "$captures/b.png"
```

The Release simulator showed zero changed paper pixels after settling. Opening, relaunch and confirmed deletion passed. The clean app passed the artwork inspection. Physical power use needs a separate Instruments measurement.

## The Living Score and guided practice

[The Living Score](docs/adr/0023-living-score.md) composes two seconds ahead using AVAudioEngine. A five-note theme changes with dawn, day, dusk and night. A local day and session seed vary timing, octave and answering phrases. Moon illumination changes the number of voices. December–February brings glass bells, March–May higher plucked tines, June–August lower plucked strings and September–November soft sustained tones. The calendar palette is the same worldwide. No location, recordings or internet are used.

Try Change sky on Home or change the atmosphere in Settings. Give the next phrase a few seconds to arrive. All six Notice worlds have their own answering notes. On The Shore, choose Beneath the surface to hear the high frequencies fade, then return to restore them. In Set something down, a stone or boat leaves a short musical echo. After 25 seconds without touch the score starts to recede, reaching silence around three minutes. Touch wakes the next phrase while music stays enabled. The Other Side suspends the score and retains its own opt-in Rain sound, including the finite locked-screen track.

Tap the speaker on Home, Notice the moment or Set something down for adaptive music and release sounds. In Draw, enable Drawing sounds separately. Higher strokes raise the pitch, slower strokes ring longer and left-to-right movement pans across the stereo field. Enable Gentle haptics in Settings → Sound and touch for one soft tap when a timed Notice the moment ends naturally. Returning to the completion screen or enabling haptics afterward won’t replay the tap. All three switches start off and reset on backgrounding. Music follows local time and the current Clear, Rain or Mist effect. Audio is synthesized locally in memory. After opt-in, music and drawing tones use media playback even in Silent Mode. Adjust media volume with the iPhone buttons and check the selected output in Control Center if audio is going to headphones. The speaker control indicates startup until the native playback clock advances. A zero-volume message clears when the volume comes back up.

Choose an object → Explore to cycle three questions or try a two-step exercise. Touch the object or use the labeled buttons. Skip practice returns to the object. All five original gestures still work without opening Explore. See [ADR 0005](docs/adr/0005-optional-music.md).

The Living Score Release build passed lint, formatting, type checking, content validation, 174 Jest tests, the Swift score and rain checks, and the soundscape and other-side Maestro flows on the iOS 27.2 Solo QA simulator. The signed solo app installed and launched on iPhone. Physical listening, locked-screen continuity and battery measurement remain manual.

Check the composer, seasonal palettes, buffer seams, release echoes and fade offline on macOS with the Xcode Swift toolchain. Pass an existing output directory to export twelve winter sky excerpts, three other seasonal examples and six daylight world excerpts for listening.

```sh
score_dir="$(mktemp -d)"
xcrun swiftc -O -module-cache-path "$score_dir/cache" modules/unrush-privacy/ios/Score.swift scripts/verify-score.swift -o "$score_dir/verify"
"$score_dir/verify"
```

## Sky and motion

All screens share a lake backdrop. The device clock sets dawn at 05:00, daylight at 08:00, dusk at 17:00 and night at 20:00 in local time. Dawn blends daylight and dusk artwork. The foreground clock is checked every 30 seconds and again on return. These are artistic time bands, independent of sunrise, location, weather services and check-in answers.

In Settings → Atmosphere, choose Clear, Rain or Mist. The effect lasts until changed or the app process restarts. No extra data is saved. Rain and mist stop moving when the screen loses focus or the app leaves the foreground. In timed worlds a moon follows elapsed time and stops when paused. Untimed omits the countdown and lets the scene unfold at its own pace. Either iOS Reduce Motion or the in-app setting keeps weather and moon static while the countdown remains readable.

## Run locally

Use Node 24.24.0 and npm 11.11.0. For simulator builds, use macOS with a compatible Xcode and an iOS runtime. The audited host used Xcode 27.2 and CocoaPods 1.16.2.

```sh
nvm use
npm install --global npm@11.11.0
npm ci
export APP_VARIANT=development EXPO_NO_TELEMETRY=1
npm run ios -- --device
```

Select a local simulator. For an installed development client use `npm run start`. Use the bundled simulator build described below for tests that restart the app or run without Metro. The non-secret variant must be explicit. EAS profiles are checked-in examples for owner-authorized builds. Expo Go lacks the selected SQLCipher native build.

## Verification

```sh
npm run lint
npm run format:check
npm run typecheck
npm run test:ci
npm run validate:content
npx --no-install expo-doctor
npx --no-install expo export --platform ios
npm run validate:content -- --release
```

The release content command is expected to exit 1 for the bundled draft. See [traceability](docs/TRACEABILITY.md), the [implementation checklist](docs/release/ios-tasks.md), and the [release report and manual steps](docs/release/ios-rc.md).

### Embedded-bundle simulator run

Use a local development variant and a simulator booted in Xcode. Choose its UDID from `xcrun simctl list devices booted`. The commands use local ad-hoc simulator signing, install to that simulator, and use Maestro 2.14.0 with Java 21 for local automation. The simulator-only Keychain entitlement is generated by the Expo plugin. It uses no Apple account or signing credential and does not apply to physical-device targets.

```sh
export APP_VARIANT=development EXPO_NO_TELEMETRY=1
export UNRUSH_SIMULATOR_ID='<local simulator UDID>'
export UNRUSH_DERIVED_DATA="$(mktemp -d)"
npx --no-install expo prebuild --platform ios --no-install
(cd ios && pod install)
xcodebuild -workspace ios/UnrushDev.xcworkspace -scheme UnrushDev \
  -configuration Release -destination "id=${UNRUSH_SIMULATOR_ID}" \
  -derivedDataPath "${UNRUSH_DERIVED_DATA}" CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=- build
xcrun simctl install "${UNRUSH_SIMULATOR_ID}" \
  "${UNRUSH_DERIVED_DATA}/Build/Products/Release-iphonesimulator/UnrushDev.app"
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
# Compare native frames in memory on an Apple Silicon simulator
xcrun --sdk iphonesimulator swiftc -target arm64-apple-ios16.0-simulator \
  -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" \
  modules/unrush-privacy/ios/MomentWorld.swift scripts/verify-worlds.swift \
  -o "$UNRUSH_DERIVED_DATA/verify-worlds"
xcrun simctl spawn "$UNRUSH_SIMULATOR_ID" "$UNRUSH_DERIVED_DATA/verify-worlds"
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/core.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/perspective.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/perspective-swipe.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/perspective-reduced-motion.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/perspective-draft.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/perspective-background.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/waiting.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/sky.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/slow.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/worlds.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/worlds-reduced-motion.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/worlds-touch.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/soundscape.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/passages.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/passages-reduced-motion.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/boat.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/passage-privacy.yaml
maestro test --udid "${UNRUSH_SIMULATOR_ID}" .maestro/wipe.yaml
```

After saving a synthetic thought and before wiping, run `scripts/check-simulator-storage.sh "$UNRUSH_SIMULATOR_ID"`. This checks the header and unkeyed SQLite behavior without printing file contents. Physical Keychain/file protection and backup behavior have a separate gate.

The playback fix passed 67 host tests, lint, formatting, strict typechecking and structural content validation. Both Release builds succeeded. The simulator soundscape flow reached the native playback confirmation and reset after backgrounding. The signed app installed and launched on iPhone 17 Pro. These checks cannot confirm what was audible through the physical output.

Notice the moment (draft 5) passed 78 tests across 18 suites, strict typechecking, lint, formatting and structural content validation. The score check verified six distinct world arrangements and six touch sounds alongside the original audio checks. Native simulator renders verified ambient motion, progress, still frames and button feedback in every world. Maestro exercised all six selections, the sky swipe, Pause and Resume, countdown visibility, music and silence, direct orb dragging, untimed reduced-motion reflection and Exit. Both embedded Release builds succeeded. The signed development app installed and launched on iPhone 17 Pro. Hands-on listening, gestures and system accessibility checks are pending on hardware. The release content check remains blocked by expert review.

The revised passage privacy flow passed on the iOS 27.2 Release simulator with Maestro 2.14.0. It verifies ink before adding synthetic text, backgrounds the app without terminating it and waits for the private controls before checking for residual content.

Optional music and practice (draft 4) passed all 65 host tests, lint, formatting, strict typechecking and structural content validation. The Swift score check verified distinct non-silent PCM for 12 sky mixes, five release cues and ten pitches. Both Release builds succeeded. On the iOS 27.2 simulator, soundscape, reduced-motion passages, temporary draft clearing and boat save/reopen/delete passed. The signed development build installed and launched on an iPhone 17 Pro. Physical listening, haptics, VoiceOver and interruptions remain unverified. The release validator still requires expert review.

Set something down (draft 3) passed all 56 host tests, lint, formatting, strict typechecking and structural content validation. Simulator and physical iPhone Release builds succeeded. On iOS 27.2 simulator the six flows for passages, sketch boats, background clearing, reduced motion, existing Waiting Room operations and wipe passed. Unkeyed database access was rejected. The signed development build installed and launched on an iPhone 17 Pro. Physical gestures, VoiceOver and runtime network capture remain unverified. Expert review still blocks release.

The living sky revision passed 45 tests across 13 suites, formatting, lint, strict typecheck and structural content validation. Both simulator and device Release builds of Unrush Dev succeeded. On the isolated iOS 27.2 simulator, the sky flow passed for Rain, timer controls, Mist, a no-writing reflection and Clear. After correcting the moon glow, Home and timer screenshots, reduced-motion navigation, core and wipe flows passed. Unkeyed SQLite access was rejected before wiping. The signed build installed and launched on an iPhone 17 Pro. Physical touch, VoiceOver, airplane mode and runtime network capture remain unverified. The release content check continues to block on expert review.

The quiet perspective flow was verified on an isolated iPhone 18 Pro simulator (iOS 27.2) using the embedded development bundle from Xcode 27.2. The direct Home → See it differently → prompt → Finish → Return home flow left the initialized encrypted QA database and transaction files byte-for-byte unchanged. All seven documented Maestro flows and the unkeyed SQLite rejection check passed. The iOS bundle exported successfully and all 27 host tests passed with Node 24.24.0 and npm 11.11.0. The redesigned flow still needs a physical-device accessibility and backgrounding check.

The 100-question surreal revision (content `1.0.0-draft.2`) passed all 34 host tests, lint, formatting, strict typecheck, and structural content validation. All nine Maestro flows passed on an iPhone 18 Pro simulator (iOS 27.2), including left/right swipes with normal and reduced motion, discard and background clearing, and no-writing completion with the encrypted synthetic database unchanged byte-for-byte. The largest iOS Dynamic Type category was checked with a compact header, scrolling through questions, visible Exit, and a successful Finish and Exit. The signed embedded development build with the accessibility refinement was installed and launched on the physical iPhone 17 Pro; physical gesture/accessibility and qualified content review remain open.

## Repository map

```text
app/                     Expo Router routes and onboarding guard
assets/                  Offline app icons for each iOS identity
src/application/         Thought and return use cases
src/domain/              Validation, calendar, recommendation and timer
src/features/            Native screen flows and shared thought editor
src/providers/           Settings, foreground lifecycle and volatile session
src/storage/             Serialized SQLCipher repository, migration and Keychain
src/ui/                  Accessible components, tokens, shared copy and navigation
modules/unrush-privacy/  Swift scene cover, protected directory, drawing and audio
plugins/                 Simulator-only Keychain build configuration
content/ and contracts/  Canonical versioned prompts and TypeScript interfaces
__tests__/ and .maestro/ Host tests and local simulator flows
docs/ and plans/         Original specification, ADRs and verification evidence
reference/prototype/     Original visual reference
```

Generated iOS targets live in ignored `ios/`. Native source lives under `modules/`. Use `expo prebuild --clean` only to regenerate `ios/` from the tracked sources and intended variant. The [toolchain ADR](docs/adr/0001-toolchain.md) and [storage ADR](docs/adr/0002-encrypted-storage.md) record the local decisions.

## Website and local preview

With Node 24.24.0, run from the repository root.

```sh
node website/build.mjs
node website/check.mjs
node_modules/.bin/eslint website/*.js website/*.mjs
node_modules/.bin/prettier --check website
python3 -m http.server 4179 --bind 127.0.0.1 --directory dist/site
```

Open http://127.0.0.1:4179/ or open dist/site/index.html directly. The static generator uses the app's standalone skyPhase function, original moon and skies, four synthetic solo simulator captures and the release drafts. Node may report module detection for sky.ts. No runtime server logic or package installation is needed for the static output. Never serve the repository root.

Local preview checks passed in Chrome at 320, 390 and 1366 CSS pixels, including sky selection, motion preference, activity images and help navigation. Physical Safari and VoiceOver review remain open. The owner approved free publication of the informational website only. GitHub Pages serves the static files from the root of the separate `gh-pages` branch at [Unrush](https://evansasuboahstetson.github.io/unrush/). Source changes on the app branch do not redeploy the website. The iPhone app policy is still a draft pending operator and contact details, support practices and final review. See ADR 0009.

### Quiet ending preview

On `codex/quiet-finish`, Home offers the four activities first, then the optional check-in. Exit returns home from Finish or a release scene. The finishing moon drifts while focused unless motion is reduced. No further tap is needed to complete the moment. My waiting room remains user-initiated. Rebuild with the solo instructions above and run `.maestro/solo-store.yaml` to capture the updated screens, including the empty lantern release. The site uses the same Home question and the message “An app designed to help you put your phone down.” This preview does not update the prior device archive.

### The Other Side · content draft 14

Tap the moon on Home. Turn the iPhone screen down on a stable surface for about half a second. Lift it at any time to reveal the clear lake. Start without turning and Clear the lake provide the same path without a gesture. Exit and Help leave the exercise. No writing, account, completion rating, stored motion history or saved exercise is involved.

Rain sound starts off on each visit. Enable it before turning over. The app synthesizes one finite track locally and uses the iOS audio background mode only for this opt-in playback. It can continue through auto-lock and app switching. Ordinary music pauses during the exercise. Gentle haptics, if enabled, adds irregular light taps that slow near the end while active. The rain haptics choice survives Help and interruptions for this visit. Taps pause when the app is inactive and resume only during an ongoing rain. Reduce Motion keeps the lake still. Motion sampling stops while inactive. If lifted while locked, return to Unrush upright to reveal the lake. See [ADR 0014](docs/adr/0014-the-other-side.md) and [ADR 0015](docs/adr/0015-rain-reveal.md).

Rain options keeps 90 seconds as the default and offers 1, 3 or 5 minutes. Leave something on the lake offers a stone or paper boat. The preview sits under the object choice. Close options keeps the selection and temporary draft. The artwork shows the first 64 characters. Neither object saves a thought or schedules a return.

A physical flip keeps the object on the lake until lift, even if the rain sound finishes first. With Start without turning, tap Clear the lake or let the timer finish. Only the visible clear lake releases the object. A stone gets one pulse with haptics enabled. The words disappear halfway through the departure, immediately for Reduce Motion, or earlier on deselection, lock, inactivity, blur or Exit. After lock the blank object can still leave. See [ADR 0016](docs/adr/0016-lake-release.md).

A lift reveals droplets on the glass unless Reduce Motion is enabled. With rain sound enabled, a foreground ending has a short water and birdsong tail. If the timer expires face down with an object, playback stops and releases the audio session. The sound switch stays on for the closing sound on lift unless muted or interrupted. Exit stops playback. See [ADR 0017](docs/adr/0017-picker-and-rain.md).

Regenerate the native iOS project in a disposable production checkout for the background audio setting. Run the native checks from the repository root.

```sh
swiftc -O modules/unrush-privacy/ios/Score.swift modules/unrush-privacy/ios/Soundscape.swift scripts/verify-other-side.swift -o /tmp/unrush-rain-check
/tmp/unrush-rain-check
maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/other-side.yaml
```

Device acceptance remains manual. Check silent and audible flips, an early lift, a 30-second auto-lock, a full 90-second fade, unlock upright, interruption, disconnected headphones, Exit, VoiceOver and larger type. Use Start without turning to isolate audio playback from gesture detection.

Prior build verification on Xcode 27.2 with Node 24.24.0 and npm 11.11.0 passed 120 host tests, strict typechecking, lint, formatting, structural copy validation and the Swift gesture and waveform checks. The iOS 27.2 Release simulator passed solo bundle inspection, the Other Side Maestro flow including a synthetic boat draft discarded on background, and the encrypted database header check. The separately development-signed solo build installed and launched on iPhone 17 Pro. Launch confirmation does not verify physical motion or background listening. Content review and hardware checks remain open.

Draft 13 verification passed 130 tests in 28 suites, lint, formatting, strict TypeScript, content validation and the Swift gesture and waveform checks. On the iOS 27.2 Release simulator, Maestro selected the boat, entered synthetic text, backgrounded and returned to a cleared draft, typed again and verified the waiting boat and final line. Solo bundle inspection and encrypted-header checks passed. The native inscription area can truncate longer text to fit the object. Release timing after physical lifts, haptic feel and VoiceOver still need hands-on confirmation.

Draft 14 passed 133 tests in 29 suites, lint, formatting, strict TypeScript, structural content validation and the Swift gesture and waveform checks. The iOS 27.2 Release simulator passed solo bundle inspection, the encrypted database check and both targeted Maestro flows (`solo-export.yaml` and `other-side.yaml`). Cancelling the folder picker left the synthetic thought visible and available to reopen. Backgrounding cleared the lake draft. Hosted CI artifact delivery and physical late-lift audio remain unverified.

### Living shore experiment · draft 15

This branch supersedes draft 14 for The Other Side. From 8 PM to 5 AM local time, Put the day down selects a stone and 15 minutes, leaving sound off unless already enabled. Rain options offers six durations up to 30 minutes. At 15 and 30 minutes there is no closing sound. Distant thunder and touches use locally generated audio. Touch the water during audible rain for notes. Hold the moon at dusk or night to dim the scene. Exit remains available. Snow in December–February and petals in March–May use the local calendar without location access.

A temporary drawing and the first 64 characters of an inscription wash away over 4.8 seconds during visible rain, immediately with Reduce Motion or on inactivity. Hold the stone for 2.8 seconds during rain to release with an exhale, or simply clear the lake. The postcard button opens the system share sheet with fixed text on bundled art. It never screenshots the screen.

Enable Keep a shoreline in Rain options before choosing an object. Its 96-byte local texture fills with pebbles, lilies and minnows. Clearing the option deletes it. The separate Set something down → Paper boat → Keep in Waiting Room flow offers an optional generic local alert after saving a dated boat. No alert is requested by saving alone. See [ADR 0018](docs/adr/0018-living-shore.md).

For Action Button or Back Tap, assign an Open URLs shortcut with `unrush:///other-side` after onboarding. No device setting is changed automatically.

The optional WidgetKit target requires a production prebuild with the App Group `group.com.unrush.app.lake` on both signing profiles. In a disposable checkout with CocoaPods 1.16.2 and xcodeproj 1.28.1, run once per clean prebuild.

```sh
APP_VARIANT=production npx expo prebuild --platform ios --no-install
ruby scripts/lake-widget.rb
(cd ios && pod install)
xcodebuild -project ios/Unrush.xcodeproj -target Lake -configuration Release -sdk iphonesimulator CODE_SIGNING_ALLOWED=NO build
```

The widget uses a zero-byte marker's modification time to request ten minutes of rings. iOS controls refresh timing. Cleanup runs while the app is active or at a later timeline read, and wipe removes the marker. This build variant is optional and excluded from regular personal-team builds.

Draft 15 passed 139 host tests across 30 suites, strict typechecking, lint, formatting, content validation, Swift gesture and waveform checks for six lengths, and the solo Release simulator build and inspection. On iOS 27.2, targeted Maestro tests covered the boat, draft clearing, stone, thunder selection, and shoreline. The URL opened the lake after iOS confirmation. Reopening retained a test pebble and confirmed clearing removed the shoreline file. The standalone unsigned widget compiled. Physical device playback, signed widget installation, alerts and sharing remain open in [release tasks](docs/release/ios-tasks.md).

### Underwater Shoreline · draft 16

Open The Other Side and tap **Shoreline** beside Help and Exit. Back returns to the current setup, including a temporary draft. The same control is available from Put the day down and after clearing the lake. Visiting never enables saving. Turn on Keep a shoreline to add a golden pebble for each subsequent stone release until the 96 spaces are filled. The natural lakebed is always visible. Disabling still requires confirmation. Backgrounding still clears temporary words and strokes.

The underwater view uses bundled artwork and a native PassageView layer for fish, suspended particles, light shafts and saved stones. Motion stops when inactive or Reduce Motion is enabled. Share a lake postcard previews the fixed caption in the app and presents only a rendered lake image with that caption to the system share sheet.

Draft 16 passed 140 host tests, strict typechecking, lint, formatting, structural validation, solo inspection, the iOS 27.2 simulator shoreline journey and encrypted storage check. The signed solo build was installed on the test iPhone. Physical interaction and VoiceOver checks remain open.

### Lake postcards · draft 18

This replaces the fixed postcard described in drafts 15–16. Open The Other Side, let the lake clear, then choose Share a lake postcard. Previewing creates no post, message or permanent copy. The editor draws from the local day or night lake artwork and a small scene description captured on clearing. Dawn mist, calendar seasons, storm shading, stars and the boat or rings reflect that visit. This is a reconstruction, never a screenshot of the exercise.

Choose a caption, flip between the lake and paper, and choose a 4:5 print or 9:16 story. Preview video shows both sides in a five-second silent H.264 loop, 720 pixels wide. After preview, Share video hands that MP4 to iOS. Share image sends the current side as a 1080-pixel-wide still. Returning to the editor or cancelling the sheet resets the preview. The editor presents the same rendered image or movie to iOS. Destination apps can change the result. Reduce Motion skips the editor flip and uses a dissolve between sides in video. Video plays only by request.

Month stamp, approximate lunar shading on night and dusk cards, wordmark, dedication and signature start off. The moon uses eight approximate phases. Season, caption and optional details may suggest timing. The address and signature are visible on both sides when included. Closing or backgrounding clears these fields. The OS share sheet and external destinations may keep a copy. Review [ADR 0019](docs/adr/0019-postcard-preview.md) before release.

Add a signature opens a separate canvas outside the scrolling form. Undo removes one stroke. Clear empties the canvas. Cancel returns without applying edits. Done applies the strokes to both faces. Backgrounding clears both committed and in-progress signatures.

In video, the back turns into view with a blank signature area. From 2.8 to 4 seconds the pen follows the original stroke order and direction, pacing the ink by distance. The complete signature rests for 0.4 seconds before the return flip. Still images, the front and Reduce Motion videos show the complete signature. No timing data is recorded.

Run the stroke checks on macOS with `swiftc modules/unrush-privacy/ios/PostcardArt.swift scripts/verify-card-ink.swift -o /tmp/verify-card-ink && /tmp/verify-card-ink`. The simulator CI job runs them before boot.

After adding the two Swift files, run `cd ios && pod install --no-repo-update` in the generated production checkout before rebuilding. Test with `maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/postcard.yaml` on an isolated simulator. Use synthetic text only.

Draft 17 passed 149 host tests, typechecking, lint, formatting, content checks, solo inspection and the iOS 27.2 Release simulator build. Maestro verified the visible preview, flip, synthetic dedication, story sizing, silent clip, back and exit. A separate simulator check verified the month stamp and wordmark. AVFoundation reported 720 × 900, four seconds, zero audio tracks and no asset metadata keys in the sampled classic clip. Exit removed the temporary movie. No external share was performed.

Draft 18 passed all 150 host tests, strict TypeScript, lint, formatting, draft validation, solo checks and the iOS Release simulator build. On the QA simulator, two synthetic strokes followed by Undo preserved the first stroke in the preview. The share sheet recognized the signed 720 × 1280 MP4 as Video. The sample lasted five seconds with zero audio tracks. Cancelling the sheet removed the temporary file. Physical drawing and external destination behavior remain unverified.

The handwriting change passed 150 host tests, the Swift stroke checks and a Release simulator build. Six decoded frames from a synthetic 720 × 1280 MP4 showed the blank back, progressive strokes and the finished signature holding steady. Physical playback and Reduce Motion still need device verification.
