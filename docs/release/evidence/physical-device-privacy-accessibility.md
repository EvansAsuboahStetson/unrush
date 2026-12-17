# Physical-device privacy and accessibility evidence

December 17, 2026. iPhone 17 Pro, iOS 27.2.1. Wired connection. Unrush Dev, `com.unrush.app.dev`, version 1.0.0, build 1. The installed development app was checked separately from the release candidate.

## Privacy

| Check | Result |
|---|---|
| Unkeyed SQLite schema read | Rejected on the iPhone. The diagnostic asked only for the schema version and opened the database read-only and immutable. |
| File protection | iOS reported Complete protection on the private directory, its database directory, and the database file. |
| Backup exclusion | iOS reported backup exclusion set on the private directory, its database directory, and the database file. Actual backup contents were not inspected. |
| Keychain accessibility | The storage key’s attributes reported When Unlocked, This Device Only. The diagnostic neither requested nor printed the key value. |
| Journal sidecars | None present during the sample. No claim about protection of sidecars when present. |
| Pending wipe marker | Absent during the ordinary storage sample. This does not verify a physical-device wipe. |
| Signed bundle inventory | All 11 privacy manifests declared tracking disabled, no tracking domains, and zero collected data types. No permission usage-description keys appeared in Info.plist. Required-reason categories declared by the manifests were file timestamps, disk space, user defaults, and system boot time. The package inventory does not verify runtime network activity. |
| Normal app restored | The temporary diagnostic was removed by reinstalling the original signed app. Xcode's device tool reported a successful launch. |

The [local Swift fixture](../../../scripts/fixtures/ios-device-privacy-probe.swift) was included only in a temporary generated AppDelegate guarded by the development app identity. To repeat the check, prepare a synthetic store in Unrush Dev, append the fixture to the generated AppDelegate, invoke `UnrushDevicePrivacyProbe.run()` at the start of `application(_:didFinishLaunchingWithOptions:)`, and launch the signed development build while attached to the Xcode console. After collecting the `UNRUSH-PRIVACY` status lines, restore the generated AppDelegate and reinstall the normal signed app. The helper reports fixed status strings and accesses only file attributes, Keychain attributes, and the SQLite schema-version result.

## Perspective draft confirmation

The owner reported a repeated discard alert on the iPhone after tapping Finish with a synthetic reflection. The embedded-bundle simulator reproduced the loop. After the fix, Keep editing returned to Perspective and a single Leave action reached the finish screen. The Perspective draft and Waiting Room Maestro flows passed. Lint, format check, type check, and all 22 host tests passed. Both Xcode Release builds succeeded, and the updated signed development app installed, launched, and displayed Home on the iPhone. The owner repeated the test with synthetic text on the iPhone and confirmed that one tap on Leave reached the finish screen.

The simulator [background regression](../../../.maestro/perspective-background.yaml) passed. It typed a synthetic draft with the keyboard open, pressed Home, and reopened Unrush without stopping it. Finish went directly to the finish screen. App-switcher masking, foreground draft clearing, live locked-device behavior, and deletion remain to be verified on the physical device.

## Accessibility

Apple Accessibility Inspector recognized the physical iPhone and could select Unrush Dev. Run Audit returned no populated report or app preview. The Inspector's Dynamic Type slider was tested and restored to its original setting. Physical large-text rendering and navigation remain unverified. VoiceOver traversal and Reduce Motion also remain open. Simulator contrast, smoke flows, and maximum-text evidence are in the [native evidence](native-checks.txt) and [contrast measurements](contrast.txt).
