"""Read-only inspection of an Unrush 1.0 simulator app or device archive."""
import pathlib
import plistlib
import sys

if len(sys.argv) != 2:
    raise SystemExit("Pass the path of a built Unrush.app or .xcarchive")
app = pathlib.Path(sys.argv[1])
if app.suffix == ".xcarchive":
    app = app / "Products/Applications/Unrush.app"
info = plistlib.loads((app / "Info.plist").read_bytes())
errors = []
# Incremental Xcode builds can retain obsolete files copied by Metro.
artwork = app / "assets" / "assets"
for name in ("boat-lake", "washi", "dream-lake"):
    if (artwork / f"{name}.png").exists():
        errors.append(f"Stale {name}.png in bundle. Clean the build product and rebuild.")
    if not (artwork / f"{name}.jpg").is_file():
        errors.append(f"Missing {name}.jpg in bundle")
if plistlib.loads((app / "Expo.plist").read_bytes()).get("EXUpdatesEnabled") is not False:
    errors.append("OTA updates must be disabled")
for key, value in {
    "CFBundleIdentifier": "com.unrush.app",
    "CFBundleDisplayName": "Unrush",
    "CFBundleShortVersionString": "1.0.0",
    "UIDeviceFamily": [1],
}.items():
    if info.get(key) != value:
        errors.append(f"Unexpected {key}")
if info.get("NSAppTransportSecurity", {}).get("NSAllowsArbitraryLoads"):
    errors.append("Unrestricted HTTP")
for key in info:
    if key.endswith("UsageDescription") or key == "NSBonjourServices":
        errors.append("Check permission declaration " + key)
for item in info.get("CFBundleURLTypes", []):
    for scheme in item.get("CFBundleURLSchemes", []):
        if scheme not in ("unrush", "com.unrush.app"):
            errors.append("Unexpected URL scheme " + scheme)
manifests = list(app.rglob("PrivacyInfo.xcprivacy"))
if not manifests:
    errors.append("Privacy manifest missing")
for path in manifests:
    data = plistlib.loads(path.read_bytes())
    for key in ("NSPrivacyTracking", "NSPrivacyTrackingDomains", "NSPrivacyCollectedDataTypes"):
        if data.get(key):
            errors.append(f"Review {key} in {path.relative_to(app)}")
for path in [app / info["CFBundleExecutable"], app / "main.jsbundle"]:
    binary = path.read_bytes()
    for marker in [b"Quiet Together", b"railway.app", b"circleRequest", b"circleOrigin", b"connectDuet"]:
        if marker in binary or marker.decode().encode("utf-16-le") in binary:
            errors.append("Pilot marker in " + path.name)
print("Checked", info.get("CFBundleIdentifier"), info.get("CFBundleShortVersionString"),
      "build", info.get("CFBundleVersion"), "and", len(manifests), "privacy manifests.")
if errors:
    raise SystemExit("\n".join(errors))
print("Solo identity, embedded bundle, permission and pilot-marker checks passed.")
