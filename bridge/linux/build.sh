#!/usr/bin/env bash
set -euo pipefail

here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
bridge="$(dirname "$here")"
version="$(node -p 'require(process.argv[1]).version' "$bridge/package.json")"
name="EmptyEpsilon-TV-$version-linux"
offline=false
if [[ "${1:-}" == --offline ]]; then
    offline=true
    name="$name-offline"
    shift
fi
if [[ $# -gt 1 || "${1:-}" == -* ]]; then
    printf 'Usage: ./build.sh [--offline] [output-directory]\n' >&2
    exit 1
fi
output="${1:-$bridge/dist}"
mkdir -p -- "$output"
output="$(cd -- "$output" && pwd)"
staging="$(mktemp -d)"
trap 'rm -rf -- "$staging"' EXIT

mkdir "$staging/$name" "$staging/$name/app"
cp -R -- "$bridge/client" "$bridge/server" "$bridge/scenarios" "$bridge/legacy" "$staging/$name/app/"
node "$bridge/tools/stage-classic.mjs" "$staging/$name/app/classic"
if [[ ! -s "$staging/$name/app/classic/packs/Angryfly.pack" || ! -s "$staging/$name/app/classic/scripts/scenario_08_atlantis.lua" ||
      ! -s "$staging/$name/app/classic/examples/scenario_atlantis_plus.lua" ]]; then
    echo "Missing classic game assets. Stopping the Linux build." >&2
    exit 1
fi
cp -- "$bridge/package.json" "$bridge/package-lock.json" "$staging/$name/app/"
cp -- "$here/install.sh" "$here/uninstall.sh" "$here/launch.mjs" "$here/config.env" "$staging/$name/"
cp -- "$bridge/docs/linux.md" "$bridge/docs/atlantis-local.md" "$bridge/docs/host.md" "$bridge/docs/screens.md" "$bridge/docs/projector.webp" \
    "$bridge/docs/long-port.webp" "$bridge/client/assets/logo.svg" "$bridge/../LICENSE" "$staging/$name/"
# Keep the guide, its examples and authored asset sources beside the
# installer. Only runtime modules and assets are copied to the TV box.
mkdir "$staging/$name/app/tools"
cp -- "$bridge"/tools/*.py "$staging/$name/app/tools/"
cp -- "$bridge/tools/"{setup-atlantis.sh,play-atlantis.mjs,atlantis-pilot.mjs,local-officers.mjs,check-atlantis-gm.mjs} "$staging/$name/app/tools/"
cp -R -- "$bridge/test" "$bridge/docs" "$staging/$name/app/"

if [[ "$offline" == true ]]; then
    # The locked JS packages are shared across both Linux architectures.
    # Stop if a future dependency would silently package a build-host binary.
    node -e '
      const {packages}=require(process.argv[1])
      for (const [name,p] of Object.entries(packages)) {
        if (p.os || p.cpu || p.libc || p.hasInstallScript)
          throw Error("Review platform-specific dependencies before bundling " + name)
      }
    ' "$bridge/package-lock.json"
    (cd "$staging/$name/app" && npm ci --omit=dev --ignore-scripts --no-bin-links --no-fund --no-audit)
    if [[ -n "$(find "$staging/$name/app/node_modules" -name '*.node' -print -quit)" ]]; then
        printf 'A native extension needs a per-platform build.\n' >&2
        exit 1
    fi
    # Hashes from https://nodejs.org/dist/v26.15.1/SHASUMS256.txt.
    # Always update the runtime and the two checksums together.
    runtime=v26.15.1
    for arch in arm64 x64; do
        case "$arch" in
            arm64) sha=47740c479c839dec174bfffccda8207540211c4d33031759fa168472f2fa6420 ;;
            x64) sha=382e7f8a496c242fcfa2063d23d7904cb5b0629a6cb059e26548f047511e41ae ;;
        esac
        folder="node-$runtime-linux-$arch"
        source="${NODE_ARCHIVES:-$staging}/$folder.tar.xz"
        if [[ -z "${NODE_ARCHIVES:-}" ]]; then
            curl --proto '=https' --fail --show-error --silent --location --retry 3 \
                "https://nodejs.org/dist/$runtime/$folder.tar.xz" --output "$source"
        fi
        node -e '
          const digest=require("node:crypto").createHash("sha256").update(require("node:fs").readFileSync(process.argv[1])).digest("hex")
          if (digest !== process.argv[2]) throw Error("Unexpected Node distribution checksum for " + process.argv[1])
        ' "$source" "$sha"
        tar -xJf "$source" -C "$staging" "$folder/bin/node" "$folder/LICENSE"
        mkdir -p "$staging/$name/runtime/$arch"
        cp "$staging/$folder/bin/node" "$staging/$folder/LICENSE" "$staging/$name/runtime/$arch/"
        chmod 755 "$staging/$name/runtime/$arch/node"
    done
fi
# Linux tar exposes macOS metadata as hundreds of ._ files. Keep Finder
# metadata and the local account name out of the portable distribution.
find "$staging/$name" -type f \( -name .DS_Store -o -name '._*' \) -delete
options=(--numeric-owner)
case "$(tar --version)" in
    *bsdtar*) options+=(--uid 0 --gid 0 --no-xattrs --no-mac-metadata) ;;
    *"GNU tar"*) options+=(--owner=0 --group=0) ;;
esac
if [[ "$offline" == true ]]; then
    archive="$name.tar.xz"
    COPYFILE_DISABLE=1 tar -cf - "${options[@]}" -C "$staging" "$name" | xz -T2 -5 >"$output/$archive"
else
    archive="$name.tar.gz"
    COPYFILE_DISABLE=1 tar -czf "$output/$archive" "${options[@]}" -C "$staging" "$name"
fi
(cd "$output" && node -e '
  const hash = require("node:crypto").createHash("sha256")
  require("node:fs").createReadStream(process.argv[1]).on("data", data=>hash.update(data))
    .on("end", ()=>console.log(hash.digest("hex")+"  "+process.argv[1]))
' "$archive" >"$archive.sha256")
printf 'Built %s\n' "$output/$archive"
