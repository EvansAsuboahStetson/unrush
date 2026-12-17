# ADR 0001 · iOS toolchain and native generation

Accepted 2026-12-17 for local implementation.

The workspace was an empty, unborn Git repository. Host audit found macOS 27.2.1 (26B131), Xcode 27.2 (27B52), iOS and simulator SDK 27.2, Apple Git 2.54.0, Node 25.8.1 and npm 11.11.0. CocoaPods was absent from the initial PATH. CoreSimulator was reachable outside the shell sandbox and reported an iOS 27.2 runtime.

Use Node 24.24.0 LTS and npm 11.11.0 with Expo 58.1.4, React Native 0.88.2 and React 19.3.0. Expo 58 supports Xcode 27 and the scene lifecycle, requires Node 22.13.x or newer, and supports iOS 16.4 or newer. Unrush selects iOS 17.0 as specified. Pin direct packages and the npm resolution in the lockfile. Generate iOS native targets with Expo prebuild. Keep custom Swift source in a local Expo module so clean prebuilds retain it. No web tooling is enabled in this phase.

Expo prebuild generates a simulator-specific Keychain entitlement. Xcode embeds it only for the simulator SDK when using local ad-hoc signing. Physical targets retain their own entitlements and require the Apple development profile for their real bundle ID. The simulator entitlement is necessary to exercise SecureStore on the audited iOS 27.2 simulator.

Sources: [Expo SDK compatibility](https://docs.expo.dev/versions/), [Expo 58](https://expo.dev/changelog/sdk-58), [Node release schedule](https://nodejs.org/en/about/previous-releases).
