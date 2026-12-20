#!/usr/bin/env bash
# Run after production prebuild in a disposable checkout. Never use a personal simulator.
set -euo pipefail
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
maestro check-syntax .maestro/*.yaml
work=$(mktemp -d)
swiftc modules/unrush-privacy/ios/PostcardArt.swift scripts/verify-card-ink.swift -o "$work/verify-card-ink"
"$work/verify-card-ink"
results="${MAESTRO_RESULTS_DIR:-$work/results}"
mkdir -p "$results"
runtime=$(xcrun simctl list runtimes -j | python3 -c '
import json,re,sys
available = [r for r in json.load(sys.stdin)["runtimes"]
             if r["isAvailable"] and re.search(r"\.iOS-[0-9-]+$", r["identifier"])]
if not available:
    sys.exit("No iOS simulator runtime is installed")
print(max(available, key=lambda r: tuple(map(int, r["version"].split("."))))["identifier"])
')
sim=$(xcrun simctl create "Unrush CI $$" com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro "$runtime")
timings="$work/timings.tsv"
: > "$timings"
name=''
report() {
  if [[ -n "$name" ]]; then
    printf '%s\t%s\terror\n' "$((SECONDS - started))" "$name" >> "$timings"
  fi
  if [[ -s "$timings" && -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
    {
      echo '### Maestro flows (slowest first)'
      echo
      echo '| Flow | Result | Elapsed |'
      echo '| --- | --- | ---: |'
      sort -rn "$timings" | while IFS=$'\t' read -r seconds flow result; do
        printf '| %s | %s | %ss |\n' "$flow" "$result" "$seconds"
      done
    } >> "$GITHUB_STEP_SUMMARY"
  fi
}
cleanup() {
  report || echo "::warning::Could not write flow timing summary"
  xcrun simctl shutdown "$sim" || true
  xcrun simctl delete "$sim" || true
}
trap cleanup EXIT
xcrun simctl bootstatus "$sim" -b
xcodebuild -version
xcodebuild -quiet -workspace ios/Unrush.xcworkspace -scheme Unrush -configuration Release \
  -destination "id=$sim" -derivedDataPath "$work/build" CODE_SIGN_IDENTITY=- build
app="$work/build/Build/Products/Release-iphonesimulator/Unrush.app"
python3 scripts/inspect-solo.py "$app"

# The legacy solo journeys target the development ID locally. Retarget only
# copies, and reinstall the same inspected Release binary before each journey.
mkdir "$work/flows"
failed=0
for source in .maestro/*.yaml; do
  started=$SECONDS
  name=$(basename "$source")
  status=pass
  grep -Eq '^appId: com\.unrush\.app(\.dev)?$' "$source"
  sed 's/^appId: com\.unrush\.app\.dev$/appId: com.unrush.app/' "$source" > "$work/flows/$name"
  echo "::group::$name"
  xcrun simctl install "$sim" "$app"
  if ! maestro test --udid "$sim" --test-output-dir "$results/$name" "$work/flows/$name"; then
    echo "::error file=$source::Maestro failed for $name"
    failed=1
    status=fail
  fi
  if [[ "$name" == solo-export.yaml ]]; then
    sh scripts/check-simulator-storage.sh "$sim" com.unrush.app
  fi
  xcrun simctl uninstall "$sim" com.unrush.app
  elapsed=$((SECONDS - started))
  printf '%s\t%s\t%s\n' "$elapsed" "$name" "$status" >> "$timings"
  echo "::endgroup::"
  printf '%s | %s | %ss\n' "$name" "$status" "$elapsed"
  name=''
done
exit "$failed"
