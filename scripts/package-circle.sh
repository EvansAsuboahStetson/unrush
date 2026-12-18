#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
stage="$(mktemp -d)"
mkdir -p "$stage/scripts" "$stage/src/domain"
cp deploy/railway/Dockerfile deploy/railway/package*.json "$stage/"
cp scripts/eclipse-stream.ts scripts/together-relay.ts "$stage/scripts/"
cp src/domain/duet.ts src/domain/together.ts "$stage/src/domain/"
printf '%s\n' "$stage"
