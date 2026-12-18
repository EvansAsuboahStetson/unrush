# Unrush iOS

A local-first iOS wellness app with Waiting Room, Perspective, Life in Slow Motion, and Enough. Use synthetic data for development and verification. The native interface uses an offline landscape, editorial typography, and Reduce Motion-aware transitions. The iOS release is gated on physical-device, content, legal and owner review. The web phase is held at the plan. See it differently opens one of 100 bundled questions (25 per perspective) at a time, with an atmospheric landscape, a horizontal swipe, Previous / Another question, and a motion-free path when Reduce Motion is enabled. The bundled sky and moon artwork is based on a fictional lake scene. The four core exercises have no runtime image-generation or network dependency. Finish works without writing or saving, and a fixed Exit is available throughout. “Write for a moment” opens a separate editor whose draft exists only in memory and clears when discarded, when leaving the exercise, or when backgrounded.

## Quiet Together development pilot

In Unrush Dev, choose **Quiet Together → Try both roles offline**. Place a lantern, choose Vega, then switch to Vega and choose Sol. Invite Sol into an Eclipse, switch back and accept. Each action is manual. Practice is local, labeled and discarded on exit or loss of focus. There are no simulated people in a live circle.

For live use, adults explicitly connect to one trusted operator. The service uses a random credential stored in device-only Keychain. Each private island holds up to six stars and one changeable object per star. A one-use code expires in ten minutes. Each person can issue a new code, invalidating their previous one. A thread appears after two independent choices. A 90-second invitation needs fresh acceptance for each three-minute Eclipse. Choose **Send a glow** for a light pulse. A chosen name needs review and separate confirmation. It is visible only to the partner in that Eclipse and can be hidden. Help and Exit remain available.

In Unrush Dev choose **Quiet Together → Open a private circle** and consent to connecting. Choose **Create a circle** or enter a one-use code and choose **Join by invitation**. The app uses a fixed Railway HTTPS origin. Give the code privately to another adult tester. The operator does not need to distribute URLs. A credential for a previous host cannot be sent to this one. Forgetting old access only deletes the device key.

### Draw together in an Eclipse

Use the updated development build on both devices. Open your mutual thread, invite your partner and accept on the other device. Wait for **Drawing together**. Trace the moon or choose **Add a star**. Gold and mint trails meet in a small constellation and disappear within eight seconds. **Erase mine** clears your color. **Pause drawing** disconnects the live canvas and clears trails for both people once the peer receives the disconnect. **End Eclipse** ends the visit for both.

Music starts off on a fresh app visit. **Hear music** and **Mute music** use this device’s existing music control. Each phone synthesizes both voices locally. Higher strokes raise pitch and horizontal position pans the sound. Muting never silences the partner. Reduce Motion removes drift and gradual fading while keeping the expiry. Offline practice lets you switch roles.

The accepted pair uses a separate secure WebSocket at `/eclipse`. A single-use pass expires after 15 seconds. The relay sees normalized coordinates, stroke starts and erase signals. There is no microphone, audio upload, drawing database, transcript or replay. A brief in-memory buffer holds up to 400 points per client. Disconnects can drop marks. Someone viewing the drawing can capture it, so keep identifying information out of the sky.

### Railway test deployment

The [Railway project](https://railway.com/project/3aa47729-1b97-4c76-8ead-271b049eb542) runs one Node 24.24.0 service with idle sleep, a [health check](https://quiet-together-production.up.railway.app/health) and a 500 MB volume mounted at `/data`. The relay refuses to start on Railway without that mount. Keep a single replica because Eclipse state is in memory and the SQLite file is local to the volume. The mobile client rejects redirects and only accepts the compiled service origin. Only the simulator can explicitly opt in to loopback.

Railway started this workspace on a no-cost trial with a one-time $5 allowance and 30 days remaining on December 18, 2026. During the Eclipse update, less than $0.001 of the trial credit had been used. No subscription was purchased. At trial exhaustion, check the [Free plan instructions](https://docs.railway.com/pricing/free-plan) and switch to Free and redeploy if required. Free services can sleep or stop at quota. Do not upgrade without authorization.

For an authorized update with Railway CLI 5.91.0, use the seven-file package below with both relay modules, both domain modules, Dockerfile and locked npm manifests (ws 7.5.15). The project is deployed manually from the local checkout.

```sh
stage="$(sh scripts/package-circle.sh)"
(
  cd "$stage" || exit 1
  railway link --project 3aa47729-1b97-4c76-8ead-271b049eb542 --environment production --service quiet-together
  railway usage
  railway volume list
  railway up --service quiet-together --detach
)
```

Use Node 24.24.0 and synthetic data. The Railway check creates and removes two temporary memberships. The live simulator flow requires a fresh test installation with no existing membership. The offline rehearsal never contacts the service.

```sh
node scripts/verify-together.ts
node scripts/verify-railway.ts
maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/together.yaml
maestro test --udid "$UNRUSH_SIMULATOR_ID" .maestro/together-live.yaml
```

For local-only testing, run `UNRUSH_CIRCLE_DB=:memory: node scripts/together-relay.ts` and set `EXPO_PUBLIC_CIRCLE_LOCAL=1` when building the simulator. The exact loopback exception is `http://127.0.0.1:8787`.

### Privacy and limits

- The existing exercises, local notes and moods never enter the circle API. While open, a live circle refreshes approximately every two seconds. The iOS transport rejects redirects and uses an ephemeral session. The operator sees connection metadata and submitted actions, including a revealed name. Peers can infer identity or take screenshots. The pilot offers pseudonyms, with no end-to-end encryption.
- A relay restart clears invitations to Eclipse, names and light pulses. Exit and backgrounding request session closure and discard the local view. Failed requests may leave an Eclipse active until its three-minute deadline. An unexpired circle and thread survive Exit. Leave removes the star, its contribution and its connections. Local wipe or forgetting a credential cannot delete server records. A circle expires after 30 days without changes. Reports retain member references for seven days. The running relay sweeps expired data every 30 seconds.
- Block hides each member from the other. Report also flags the subject in the relay database. No staffed moderation service, public matching, chat, voice, photo uploads or emergency monitoring is provided. One circle per installation. See [the pilot decision](docs/adr/0006-quiet-together.md) and [release gates](docs/release/ios-rc.md).

## Notice the moment

Swipe the floating object, use the arrows or choose one of six thumbnails. Choose 1, 3 or 5 minutes or Untimed. Tap the object or Start to enter. Pause and Exit stay at the top. Hide countdown keeps the progress bar and the scene visible. Reflect offers one optional prompt with no response field or storage. The timed ending waits for Finish. Untimed continues until End early or Exit.

| World | Touch | Visual timer |
| --- | --- | --- |
| A universe in a cup | Stir the galaxy | A gold star circles the rim |
| The sky beneath you | Drag or hold a cloud | The moon crosses the floating islands |
| The garden of touch | Brush the grass | Flowers open in sequence |
| The invisible orchestra | Bring orbs together for a chord, touch the dark one to mute | Stars connect into a ring |
| Catching sunlight | Move the prism or pinch the beams together | The sun traces an arc |
| The world that waits | Touch the seed or let it grow by itself | A forest branches out |

Every scene has a labeled button. Reduce Motion replaces continuous movement with still artwork, direct touch feedback and a readable timer. Music starts off. Tap the speaker to hear a local arrangement for the current world, time of day and atmosphere. Touch adds notes. No microphone, network or account is needed. After a native change, run `(cd ios && pod install --no-repo-update)` and rebuild.

## Set something down

From Home or check-in, pick Stone, Knot, Rain, Lantern or Paper boat. Write and Draw are optional and can be combined. Use a gesture or the equivalent button. The release returns directly to Home without asking for a rating. The system and in-app motion settings both skip animation. Exit and backgrounding discard unsaved work.

A boat can always sail without saving. To keep words or a drawing, choose **Keep in Waiting Room**, review the contents and optional revisit time, then **Save thought**. A drawing alone appears as “Drawing”. The original is shown on its Waiting Room detail screen. Sketches are viewable there and removed with their thought. The editor can change the text and date. A sketch is limited to 64 strokes and 1,200 points. The artwork shows a short inscription while the confirmation editor shows the full text. See [ADR 0004](docs/adr/0004-set-something-down.md) for the encrypted schema upgrade.

The artwork uses UIKit and Core Graphics in the local Expo module. After updating this native module, run `(cd ios && pod install --no-repo-update)` and rebuild the app. A JavaScript refresh alone cannot register the new view.

## Optional sound and guided practice

Tap the speaker on Home, Notice the moment or Set something down for adaptive music and release sounds. In Draw, enable Drawing sounds separately. Higher strokes raise the pitch, slower strokes ring longer and left-to-right movement pans across the stereo field. Settings → Sound and touch also offers independent gentle haptics. All three switches start off and reset on backgrounding. Music follows local time and the current Clear, Rain or Mist effect. Audio is synthesized locally in memory. After opt-in, music and drawing tones use media playback even in Silent Mode. Adjust media volume with the iPhone buttons and check the selected output in Control Center if audio is going to headphones. The speaker control indicates startup until the native playback clock advances. A zero-volume message clears when the volume comes back up.

Choose an object → Explore to cycle three questions or try a two-step exercise. Touch the object or use the labeled buttons. Skip practice returns to the object. All five original gestures still work without opening Explore. See [ADR 0005](docs/adr/0005-optional-music.md).

Check the original PCM score offline on macOS with the Xcode Swift toolchain. Pass an existing output directory to the executable to export the twelve sky loops and six daylight world loops for review.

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

The Railway connection update passed 87 host tests, strict typecheck, lint, formatting, content validation and both development Release builds. The simulator created, exited, reopened and left a hosted circle without a server field. The HTTPS check completed a two-member synthetic session and revoked both credentials. The signed build installed and launched on the physical iPhone. Two physical phones have not been tested together.

Quiet Together (draft 6) passed 86 host tests across 20 suites, lint, formatting, strict typechecking and structural content validation. The relay integration check verified isolation, one-use codes, mutual choice, disclosure, restart, reporting, blocking and leaving. Native frame checks covered still and animated community artwork. Simulator checks covered both practice roles, a live loopback circle, placing a lantern, returning and leaving. Both embedded Release development builds succeeded. The signed app installed and launched on an iPhone 17 Pro. Multi-phone use over HTTPS is unverified. Expert review remains pending.

Notice the moment (draft 5) passed 78 tests across 18 suites, strict typechecking, lint, formatting and structural content validation. The score check verified six distinct world arrangements and six touch sounds alongside the original audio checks. Native simulator renders verified ambient motion, progress, still frames and button feedback in every world. Maestro exercised all six selections, the sky swipe, Pause and Resume, countdown visibility, music and silence, direct orb dragging, untimed reduced-motion reflection and Exit. Both embedded Release builds succeeded. The signed development app installed and launched on iPhone 17 Pro. Hands-on listening, gestures and system accessibility checks are pending on hardware. The release content check remains blocked by expert review.

Optional music and practice (draft 4) passed all 65 host tests, lint, formatting, strict typechecking and structural content validation. The Swift score check verified distinct non-silent PCM for 12 sky mixes, five release cues and ten pitches. Both Release builds succeeded. On the iOS 27.2 simulator, soundscape, reduced-motion passages, temporary draft clearing and boat save/reopen/delete passed. The signed development build installed and launched on an iPhone 17 Pro. Physical listening, haptics, VoiceOver and interruptions remain unverified. The release validator still requires expert review.

Set something down (draft 3) passed all 56 host tests, lint, formatting, strict typechecking and structural content validation. Simulator and physical iPhone Release builds succeeded. On iOS 27.2 simulator the six flows for passages, sketch boats, background clearing, reduced motion, existing Waiting Room operations and wipe passed. Unkeyed database access was rejected. The signed development build installed and launched on an iPhone 17 Pro. Physical gestures, VoiceOver and runtime network capture remain unverified. Expert review still blocks release.

The living sky revision passed 45 tests across 13 suites, formatting, lint, strict typecheck and structural content validation. Both simulator and device Release builds of Unrush Dev succeeded. On the isolated iOS 27.2 simulator, the sky flow passed for Rain, timer controls, Mist, a no-writing reflection and Clear. After correcting the moon glow, Home and timer screenshots, reduced-motion navigation, core and wipe flows passed. Unkeyed SQLite access was rejected before wiping. The signed build installed and launched on an iPhone 17 Pro. Physical touch, VoiceOver, airplane mode and runtime network capture remain unverified. The release content check continues to block on expert review.

The quiet perspective flow was verified on an isolated iPhone 18 Pro simulator (iOS 27.2) using the embedded development bundle from Xcode 27.2. The direct Home → See it differently → prompt → Finish → Return home flow left the initialized encrypted QA database and transaction files byte-for-byte unchanged. All seven documented Maestro flows and the unkeyed SQLite rejection check passed. The iOS bundle exported successfully and all 27 host tests passed with Node 24.24.0 and npm 11.11.0. The redesigned flow still needs a physical-device accessibility and backgrounding check.

The 100-question surreal revision (content `1.0.0-draft.2`) passed all 34 host tests, lint, formatting, strict typecheck, and structural content validation. All nine Maestro flows passed on an iPhone 18 Pro simulator (iOS 27.2), including left/right swipes with normal and reduced motion, discard and background clearing, and no-writing completion with the encrypted synthetic database unchanged byte-for-byte. The largest iOS Dynamic Type category was checked with a compact header, scrolling through questions, visible Exit, and a successful Finish and Exit. The signed embedded development build with the accessibility refinement was installed and launched on the physical iPhone 17 Pro; physical gesture/accessibility and qualified content review remain open.

## Repository map

```text
app/                     Expo Router routes and onboarding guard
assets/                  Offline app icons for each iOS identity
src/application/         Thought and optional rating use cases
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

### Eclipse duet verification · December 18, 2026

Draft 7 passed 92 tests in 23 suites, strict typechecking, lint, formatting and structural content validation. The simulator and connected iPhone Release builds of Unrush Dev succeeded. The signed development app installed and launched on the phone. Native checks compared both trails and expiry under Reduce Motion and verified 20 distinct synthesized duet tones. Local and Railway two-client checks verified bidirectional strokes, erase and session closure using temporary memberships. Production content approval and two-device listening remain open.

The offline simulator rehearsal ran in two parts. Joining, drawing, enabling and muting music, Add a star and Erase mine passed. Maestro’s first scroll drew on the canvas. After moving the gesture to the margin, the remaining steps passed in the same session through Send a glow, End Eclipse and Exit.
