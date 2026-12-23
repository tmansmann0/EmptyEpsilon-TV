#!/usr/bin/env bash
set -euo pipefail

here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
bridge="$(dirname "$here")"
version="$(node -p 'require(process.argv[1]).version' "$bridge/package.json")"
target="${1:-all}"
case "$target" in
  all) targets=(macos-arm64 macos-x64 windows-x64 windows-arm64) ;;
  macos-arm64|macos-x64|windows-x64|windows-arm64) targets=("$target") ;;
  *) printf 'Usage: ./build.sh [all|macos-arm64|macos-x64|windows-x64|windows-arm64] [output-directory]\n' >&2; exit 1 ;;
esac
if [[ $# -gt 2 || "${2:-}" == -* ]]; then
  printf 'Usage: ./build.sh [target] [output-directory]\n' >&2
  exit 1
fi
if [[ ! "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  printf 'Use a numeric major.minor.patch version for the desktop packages.\n' >&2
  exit 1
fi

output="${2:-$bridge/dist/desktop}"
mkdir -p -- "$output"
output="$(cd -- "$output" && pwd)"
staging="$(mktemp -d)"
trap 'rm -rf -- "$staging"' EXIT
runtime=v26.15.1
go_bin="${GO_BIN:-go}"

for platform in "${targets[@]}"; do
  case "$platform" in
    macos-*)
      if [[ "$(uname -s)" != Darwin ]]; then
        printf 'Mac packages require macOS with the Xcode command-line tools.\n' >&2; exit 1
      fi
      ;;
    windows-*) command -v "$go_bin" >/dev/null || { printf 'Install Go or set GO_BIN to cross-build Windows.\n' >&2; exit 1; } ;;
  esac
done

# Install only the locked game packages in a clean staging directory. They
# are shared across all four builds: stop if a future lockfile adds native code.
mkdir "$staging/app"
cp -R -- "$bridge/client" "$bridge/server" "$bridge/scenarios" "$bridge/legacy" "$staging/app/"
node "$bridge/tools/stage-classic.mjs" "$staging/app/classic"
if [[ ! -s "$staging/app/classic/packs/Angryfly.pack" || ! -s "$staging/app/classic/scripts/scenario_08_atlantis.lua" ]]; then
  echo "Missing classic game assets. Stopping the desktop build." >&2
  exit 1
fi
cp -- "$bridge/package.json" "$bridge/package-lock.json" "$here/launch.mjs" "$here/platform.mjs" "$here/config.env" "$staging/app/"
node -e '
  const { packages } = require(process.argv[1])
  for (const [name, p] of Object.entries(packages)) {
    if (p.os || p.cpu || p.libc || p.hasInstallScript)
      throw Error("Review platform-specific dependency before bundling " + name)
  }
' "$bridge/package-lock.json"
(cd "$staging/app" && npm ci --omit=dev --ignore-scripts --no-bin-links --no-fund --no-audit)
if [[ -n "$(find "$staging/app/node_modules" -name '*.node' -print -quit)" ]]; then
  printf 'A native extension needs a per-platform build.\n' >&2
  exit 1
fi
find "$staging/app" -type f \( -name .DS_Store -o -name '._*' \) -delete

make_mac_icon() {
  local iconset="$staging/EmptyEpsilonTV.iconset"
  mkdir "$iconset"
  for size in 16 32 128 256 512; do
    sips -z "$size" "$size" "$bridge/client/assets/icon-512.png" --out "$iconset/icon_${size}x${size}.png" >/dev/null
    sips -z "$((size * 2))" "$((size * 2))" "$bridge/client/assets/icon-512.png" --out "$iconset/icon_${size}x${size}@2x.png" >/dev/null
  done
  iconutil -c icns "$iconset" -o "$staging/EmptyEpsilonTV.icns"
}

make_windows_icon() {
  # Windows ICO files support a PNG payload. Use the game's existing 192px icon.
  node - "$bridge/client/assets/icon-192.png" "$staging/icon.ico" <<'NODE'
const { readFileSync, writeFileSync } = require('node:fs')
const png = readFileSync(process.argv[2])
const header = Buffer.alloc(22)
header.writeUInt16LE(1, 2) // ICO type
header.writeUInt16LE(1, 4) // one image
header[6] = header[7] = 192
header.writeUInt16LE(1, 10)
header.writeUInt16LE(32, 12)
header.writeUInt32LE(png.length, 14)
header.writeUInt32LE(header.length, 18)
writeFileSync(process.argv[3], Buffer.concat([header, png]))
NODE
}

for platform in "${targets[@]}"; do
  arch="${platform##*-}"
  # Published hashes from https://nodejs.org/dist/v26.15.1/SHASUMS256.txt.
  # Keep the Node release aligned with the Linux offline package.
  case "$platform" in
    macos-arm64) folder="node-$runtime-darwin-arm64"; extension=tar.xz; sha=6c0bb15defe2f5ce840456c1fbb47a9e53a5783ae6a6da0014b73bb81f0d2d20 ;;
    macos-x64) folder="node-$runtime-darwin-x64"; extension=tar.xz; sha=ebe87985d5839d0a8e44eadaab59b7beb8c06e5f76edd492c3f00c4859311fc9 ;;
    windows-x64) folder="node-$runtime-win-x64"; extension=zip; sha=d2547f11d5f9b9d227c73ae32ce7c47ea9acfdf1fe77421268909c5e0c37de1e ;;
    windows-arm64) folder="node-$runtime-win-arm64"; extension=zip; sha=41319cc1ed09ff2ec785fcc23343867d03e9479c5ebed3546a7fa50fb220729a ;;
  esac
  distribution="$folder.$extension"
  source="${NODE_ARCHIVES:-$staging}/$distribution"
  if [[ -z "${NODE_ARCHIVES:-}" ]]; then
    curl --proto '=https' --fail --show-error --silent --location --retry 3 \
      "https://nodejs.org/dist/$runtime/$distribution" --output "$source"
  fi
  node -e '
    const digest=require("node:crypto").createHash("sha256").update(require("node:fs").readFileSync(process.argv[1])).digest("hex")
    if (digest !== process.argv[2]) throw Error("Unexpected Node distribution checksum for " + process.argv[1])
  ' "$source" "$sha"

  name="EmptyEpsilon-TV-$version-$platform"
  destination="$staging/$name"
  mkdir -p "$destination/source"
  cp -- "$here/Read Me.txt" "$bridge/../LICENSE" "$destination/"
  cp -R -- "$bridge/docs" "$destination/"
  cp -R -- "$here" "$destination/source/desktop"
  cp -R -- "$bridge/test" "$bridge/tools" "$destination/source/"

  if [[ "$platform" == macos-* ]]; then
    bundle="$destination/EmptyEpsilon TV.app"
    mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Helpers" "$bundle/Contents/Resources"
    cp -R -- "$staging/app" "$bundle/Contents/Resources/"
    cp -- "$here/Info.plist" "$bundle/Contents/Info.plist"
    /usr/libexec/PlistBuddy -c "Set CFBundleShortVersionString $version" -c "Set CFBundleVersion $version" "$bundle/Contents/Info.plist"
    [[ -f "$staging/EmptyEpsilonTV.icns" ]] || make_mac_icon
    cp -- "$staging/EmptyEpsilonTV.icns" "$bundle/Contents/Resources/"
    tar -xJf "$source" -C "$staging" "$folder/bin/node" "$folder/LICENSE"
    cp -- "$staging/$folder/bin/node" "$bundle/Contents/Helpers/node"
    cp -- "$staging/$folder/LICENSE" "$bundle/Contents/Resources/Node-LICENSE"
    chmod 755 "$bundle/Contents/Helpers/node"
    clang_arch="$arch"
    [[ "$arch" != x64 ]] || clang_arch=x86_64
    xcrun clang -O2 -fobjc-arc -framework AppKit -mmacosx-version-min=13.5 -arch "$clang_arch" \
      "$here/macos.m" -o "$bundle/Contents/MacOS/EmptyEpsilon TV"
    plutil -lint "$bundle/Contents/Info.plist"
    codesign --force --sign - "$bundle"
    codesign --verify --deep --strict "$bundle"
  else
    mkdir "$destination/runtime"
    cp -R -- "$staging/app" "$destination/"
    unzip -q "$source" "$folder/node.exe" "$folder/LICENSE" -d "$staging"
    cp -- "$staging/$folder/node.exe" "$staging/$folder/LICENSE" "$destination/runtime/"
    [[ -f "$staging/icon.ico" ]] || make_windows_icon
    cp -- "$staging/icon.ico" "$destination/app/"
    go_arch="$arch"
    [[ "$arch" != x64 ]] || go_arch=amd64
    env GOTOOLCHAIN=local GOPROXY=off GO111MODULE=off GOCACHE="${GOCACHE:-$staging/go-cache}" CGO_ENABLED=0 GOOS=windows GOARCH="$go_arch" \
      "$go_bin" build -trimpath -buildvcs=false -ldflags='-s -w -H=windowsgui' -o "$destination/EmptyEpsilon TV.exe" "$here/windows.go"
    go_root="$(env GOTOOLCHAIN=local "$go_bin" env GOROOT)"
    cp -- "$go_root/LICENSE" "$destination/runtime/Go-LICENSE"
    cp -- "$go_root/PATENTS" "$destination/runtime/Go-PATENTS"
  fi
  printf 'Node.js %s\nDistribution: https://nodejs.org/dist/%s/%s\nSHA-256: %s\n' \
    "$runtime" "$runtime" "$distribution" "$sha" > "$destination/Runtime.txt"

  find "$destination" -type f \( -name .DS_Store -o -name '._*' \) -delete
  archive="$name.zip"
  (cd "$staging" && COPYFILE_DISABLE=1 zip -q -r -y -X "$archive" "$name" && node -e '
    const hash = require("node:crypto").createHash("sha256")
    require("node:fs").createReadStream(process.argv[1]).on("data", data=>hash.update(data))
      .on("end", ()=>console.log(hash.digest("hex")+"  "+process.argv[1]))
  ' "$archive" > "$archive.sha256")
  mv -f -- "$staging/$archive" "$staging/$archive.sha256" "$output/"
  rm -rf -- "$destination" "$staging/$folder"
  printf 'Built %s\n' "$output/$archive"
done
