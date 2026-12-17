# Unrush

Local-first iOS wellness app. The implementation and verification follow the [iOS plan](plans/01_IOS_IMPLEMENTATION.md). Use synthetic data until the release gates are satisfied.

Use Node 24.24.0 and npm 11.11.0. On macOS with Xcode and CocoaPods, run:

```sh
nvm use
npm ci
export APP_VARIANT=development EXPO_NO_TELEMETRY=1
npm run ios -- --device
```

Select a local simulator. For an installed development client use `npm run start`. Expo Go cannot validate the SQLCipher build.

```sh
npm run lint
npm run format:check
npm run typecheck
npm run test:ci
npm run validate:content
npx --no-install expo-doctor
```

See the [toolchain ADR](docs/adr/0001-toolchain.md), [task checklist](docs/release/ios-tasks.md), and [traceability matrix](docs/TRACEABILITY.md).
