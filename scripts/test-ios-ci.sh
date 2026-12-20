#!/usr/bin/env bash
# Exercise the CI driver with fake tools and synthetic journeys, without booting iOS.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
sandbox=$(mktemp -d)
trap 'rm -rf "$sandbox"' EXIT
cd "$sandbox"
mkdir bin scripts .maestro
export PATH="$sandbox/bin:$PATH" TMPDIR="$sandbox"
export GITHUB_STEP_SUMMARY="$sandbox/summary" MAESTRO_RESULTS_DIR="$sandbox/results"
for name in first solo-export third; do
  echo 'appId: com.unrush.app.dev' > ".maestro/$name.yaml"
done
cat > bin/xcrun <<'STUB'
#!/bin/sh
case "$2" in
  list) echo '{"runtimes":[{"isAvailable":true,"identifier":"com.apple.CoreSimulator.SimRuntime.iOS-27-2","version":"27.2"}]}' ;;
  create) echo test-simulator ;;
  *) echo "$2" >> calls ;;
esac
STUB
cat > bin/maestro <<'STUB'
#!/bin/bash
[[ $1 == test ]] || exit 0
grep -qx 'appId: com.unrush.app' "${!#}" || exit 2
[[ "${!#}" != */solo-export.yaml || -z "${FAIL_EXPORT:-}" ]]
STUB
cat > bin/swiftc <<'STUB'
#!/bin/bash
cp /usr/bin/true "${!#}"
STUB
printf '#!/bin/sh\nexit 0\n' > bin/xcodebuild
chmod +x bin/*
touch scripts/inspect-solo.py
echo 'echo storage >> calls' > scripts/check-simulator-storage.sh
for expected in fail pass; do
  : > calls
  : > "$GITHUB_STEP_SUMMARY"
  export FAIL_EXPORT=''
  if [[ $expected == fail ]]; then export FAIL_EXPORT=1; fi
  if bash "$root/scripts/ios-ci.sh" > log; then actual=pass; else actual=fail; fi
  [[ $actual == "$expected" ]]
  [[ $(grep -cx install calls) == 3 && $(grep -cx uninstall calls) == 3 ]]
  grep -qx storage calls
  grep -qx delete calls
  for name in first solo-export third; do
    result=pass
    if [[ $name == solo-export ]]; then result=$expected; fi
    grep -Eq "^\\| $name.yaml \\| $result \\| [0-9]+s \\|$" "$GITHUB_STEP_SUMMARY"
  done
done
# A storage check error must stop the job and retain the partial timing report.
echo 'exit 1' > scripts/check-simulator-storage.sh
: > "$GITHUB_STEP_SUMMARY"
if bash "$root/scripts/ios-ci.sh" > log; then exit 1; fi
grep -Fq '| first.yaml | pass |' "$GITHUB_STEP_SUMMARY"
grep -Fq '| solo-export.yaml | error |' "$GITHUB_STEP_SUMMARY"
if grep -Fq third.yaml "$GITHUB_STEP_SUMMARY"; then exit 1; fi
echo 'CI flow timing, isolation, storage and failure handling passed'
