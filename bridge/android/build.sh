#!/usr/bin/env bash
set -euo pipefail

here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
bridge="$(dirname "$here")"
output="${1:-$bridge/dist/android}"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
tools="$sdk/build-tools/34.0.0"
platform="$sdk/platforms/android-34/android.jar"

if [[ $# -gt 1 || -z "$sdk" || ! -f "$platform" || ! -x "$tools/aapt2" ]]; then
  printf 'Set ANDROID_HOME to an SDK with platform android-34 and build-tools 34.0.0.\n' >&2
  printf 'Usage: ./build.sh [output-directory]\n' >&2
  exit 1
fi
if [[ -z "${JAVA_HOME:-}" || ! -x "$JAVA_HOME/bin/javac" ]]; then
  printf 'Set JAVA_HOME to a JDK 17 installation.\n' >&2
  exit 1
fi
export JAVA_HOME
version="${ANDROID_BUILD_VERSION:-$(node -p 'require(process.argv[1]).version' "$bridge/package.json")}"
version_code="$(node -e '
  const version=process.argv[1]
  if(!/^\d+\.\d{1,2}\.\d{1,2}$/.test(version)) throw Error("Use a numeric Android build version.")
  const [major,minor,patch]=version.split(".").map(Number)
  console.log(major*10000+minor*100+patch)
' "$version")"
mkdir -p -- "$output"
output="$(cd -- "$output" && pwd)"
staging="$(mktemp -d)"
trap 'rm -rf -- "$staging"' EXIT

mkdir -p "$staging"/{assets,classes,dex,res/drawable-nodpi}
node "$bridge/site/build.mjs" "$staging/assets/game" --android
node "$here/hangar-textures.mjs" "$staging/assets/game/client/assets/hangar"
bash "$here/qwen/build.sh" "$staging" "$sdk"
cp "$bridge/client/assets/icon-192.png" "$staging/res/drawable-nodpi/bridge_icon.png"
"$tools/aapt2" compile --dir "$staging/res" -o "$staging/res.zip"
"$tools/aapt2" link -o "$staging/unsigned.apk" -I "$platform" --manifest "$here/AndroidManifest.xml" \
  --version-code "$version_code" --version-name "$version" -A "$staging/assets" -R "$staging/res.zip" \
  -0 mp3 -0 wav -0 ogg -0 mp4 -0 pack
"$JAVA_HOME/bin/javac" --release 8 -classpath "$platform" -d "$staging/classes" \
  "$here"/src/tv/emptyepsilon/android/*.java
"$JAVA_HOME/bin/jar" cf "$staging/classes.jar" -C "$staging/classes" .
"$tools/d8" --lib "$platform" --min-api 30 --release --output "$staging/dex" "$staging/classes.jar"
(cd "$staging/dex" && zip -q -j "$staging/unsigned.apk" ./*.dex)
(cd "$staging/native" && zip -q -r "$staging/unsigned.apk" lib)
"$tools/zipalign" -f 4 "$staging/unsigned.apk" "$staging/aligned.apk"

file="EmptyEpsilon-TV-$version-android-thor.apk"
keystore="${ANDROID_SIGNING_KEYSTORE:-}"
if [[ -z "$keystore" ]]; then
  file="EmptyEpsilon-TV-$version-android-thor-test.apk"
  keystore="${ANDROID_TEST_KEYSTORE:-$output/.test.keystore}"
  if [[ ! -f "$keystore" ]]; then
    (umask 077; "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$keystore" -storepass android -keypass android \
      -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=EmptyEpsilon TV Test")
  fi
  signing=(--ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android)
else
  : "${ANDROID_SIGNING_ALIAS:?Set the release key alias.}"
  : "${ANDROID_SIGNING_PASSWORD:?Set the release keystore password.}"
  export ANDROID_SIGNING_PASSWORD
  signing=(--ks-key-alias "$ANDROID_SIGNING_ALIAS" --ks-pass env:ANDROID_SIGNING_PASSWORD)
  if [[ -n "${ANDROID_SIGNING_KEY_PASSWORD:-}" ]]; then
    export ANDROID_SIGNING_KEY_PASSWORD
    signing+=(--key-pass env:ANDROID_SIGNING_KEY_PASSWORD)
  fi
fi
"$tools/apksigner" sign --ks "$keystore" "${signing[@]}" \
  --v4-signing-enabled false --out "$staging/$file" "$staging/aligned.apk"
"$tools/apksigner" verify "$staging/$file"
"$tools/zipalign" -c 4 "$staging/$file"
mv -- "$staging/$file" "$output/$file"
(cd "$output" && shasum -a 256 "$file" > "$file.sha256")
printf 'Built %s\n' "$output/$file"
