#!/usr/bin/env bash
set -euo pipefail

here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
bridge="$(dirname "$here")"
version="$(node -p 'require(process.argv[1]).version' "$bridge/package.json")"
name="EmptyEpsilon-TV-$version-linux"
output="${1:-$bridge/dist}"
mkdir -p -- "$output"
output="$(cd -- "$output" && pwd)"
staging="$(mktemp -d)"
trap 'rm -rf -- "$staging"' EXIT

mkdir "$staging/$name" "$staging/$name/app"
cp -R -- "$bridge/client" "$bridge/server" "$bridge/scenarios" "$staging/$name/app/"
cp -- "$bridge/package.json" "$bridge/package-lock.json" "$staging/$name/app/"
cp -- "$here/install.sh" "$here/uninstall.sh" "$here/launch.mjs" "$here/config.env" "$staging/$name/"
cp -- "$bridge/docs/linux.md" "$bridge/docs/host.md" "$bridge/client/assets/logo.svg" "$bridge/../LICENSE" "$staging/$name/"
# Keep the guide, its examples and authored asset sources beside the
# installer. Only runtime modules and assets are copied to the TV box.
mkdir "$staging/$name/app/tools"
cp -- "$bridge"/tools/*.py "$staging/$name/app/tools/"
cp -R -- "$bridge/test" "$bridge/docs" "$staging/$name/app/"
tar -czf "$output/$name.tar.gz" -C "$staging" "$name"
printf 'Built %s\n' "$output/$name.tar.gz"
