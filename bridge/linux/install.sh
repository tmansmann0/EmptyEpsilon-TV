#!/usr/bin/env bash
set -euo pipefail
umask 077

fail() { printf 'EmptyEpsilon TV: %s\n' "$*" >&2; exit 1; }
here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
autostart=keep
case "${1:-}" in
    '') ;;
    --autostart) autostart=yes ;;
    --no-autostart) autostart=no ;;
    *) fail 'Usage: ./install.sh [--autostart | --no-autostart]' ;;
esac
[[ $# -le 1 ]] || fail 'Expected at most one option.'
[[ "$(uname -s)" == Linux ]] || fail 'Run this installer on your Linux TV box.'
case "$(uname -m)" in
    x86_64) arch=x64 ;;
    aarch64|arm64) arch=arm64 ;;
    *) fail 'This bundle supports amd64 and arm64 Linux.' ;;
esac
[[ "$(id -u)" != 0 ]] || fail 'Run this installer as the desktop user.'

flock_bin="$(command -v flock)" || fail 'Install flock from util-linux.'
offline=false
if [[ -d "$here/runtime" ]]; then
    offline=true
    runtime="$here/runtime/$arch"
    node_bin="$runtime/node"
    [[ -x "$node_bin" && -f "$runtime/LICENSE" && -d "$here/app/node_modules" ]] ||
        fail 'Incomplete offline bundle. Extract the whole archive on a Linux filesystem.'
else
    node_bin="$(command -v node)" || fail 'Install Node.js 22.13 or newer, or use the offline package.'
    npm_bin="$(command -v npm)" || fail 'Install npm or use the offline package.'
fi
if ! "$node_bin" -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 13) ? 0 : 1)'; then
    if [[ "$offline" == true ]]; then
        fail 'Could not run bundled Node. Check libatomic1 and libstdc++6, and extract on a Linux filesystem that allows executables.'
    fi
    fail 'A working Node.js 22.13 or newer is required.'
fi

data="${XDG_DATA_HOME:-$HOME/.local/share}/emptyepsilon-tv"
config="${XDG_CONFIG_HOME:-$HOME/.config}/emptyepsilon-tv"
state="${XDG_STATE_HOME:-$HOME/.local/state}/emptyepsilon-tv"
applications="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
autostarts="${XDG_CONFIG_HOME:-$HOME/.config}/autostart"
bin="$HOME/.local/bin"
desktop_id="io.github.tmansmann0.EmptyEpsilonTV.desktop"
launcher="$bin/emptyepsilon-tv"

if [[ -d "$here/app" ]]; then
    source_app="$here/app"
    icon="$here/logo.svg"
    license="$here/LICENSE"
else
    source_app="$(dirname "$here")"
    icon="$source_app/client/assets/logo.svg"
    license="$source_app/../LICENSE"
fi
[[ -f "$source_app/server/main.js" && -f "$source_app/package-lock.json" && -f "$icon" ]] ||
    fail 'Missing application files. Extract the whole bundle first.'

# If the user has already configured an alternate executable, check that too.
browser_found=false
if [[ -f "$config/.env" ]]; then
    configured_browser="$("$node_bin" --env-file="$config/.env" -p 'process.env.CHROMIUM_BIN || ""')"
else
    configured_browser="${CHROMIUM_BIN:-}"
fi
if [[ -n "$configured_browser" ]]; then
    candidates=("$configured_browser")
else
    candidates=(chromium chromium-browser google-chrome-stable google-chrome /snap/bin/chromium)
fi
for candidate in "${candidates[@]}"; do
    if [[ -n "$candidate" ]] && command -v "$candidate" >/dev/null; then
        browser_found=true
        break
    fi
done
[[ "$browser_found" == true ]] || fail 'Install Chromium or Google Chrome, or correct CHROMIUM_BIN in .env.'

mkdir -p -- "$data" "$config" "$state" "$applications" "$bin"
exec 9>"$state/session.lock"
"$flock_bin" -n 9 || fail 'Close the TV game before installing an update.'

stage="$(mktemp -d "$data/.install.XXXXXXXX")"
backup=''
cleanup() {
    if [[ -n "$backup" && -d "$backup" && ! -d "$data/app" ]]; then
        mv -- "$backup" "$data/app"
    fi
    rm -rf -- "$stage"
}
trap cleanup EXIT

mkdir "$stage/app"
cp -R -- "$source_app/client" "$source_app/server" "$source_app/scenarios" "$source_app/legacy" "$stage/app/"
if [[ -d "$source_app/classic" ]]; then
    cp -R -- "$source_app/classic" "$stage/app/"
else
    "$node_bin" "$source_app/tools/stage-classic.mjs" "$stage/app/classic"
fi
cp -- "$source_app/package.json" "$source_app/package-lock.json" "$stage/app/"
mkdir -p -- "$stage/app/tools" "$stage/app/docs"
cp -- "$source_app/tools/"{setup-atlantis.sh,play-atlantis.mjs,atlantis-pilot.mjs,local-officers.mjs,check-atlantis-gm.mjs} "$stage/app/tools/"
cp -- "$source_app/docs/atlantis-local.md" "$stage/app/docs/"
cp -- "$here/launch.mjs" "$here/uninstall.sh" "$icon" "$license" "$stage/app/"
cd -- "$stage/app"
if [[ "$offline" == true ]]; then
    cp -R -- "$source_app/node_modules" ./
    cp -R -- "$runtime" runtime
    node_bin="$data/app/runtime/node"
    verify_node="$stage/app/runtime/node"
else
    "$npm_bin" ci --omit=dev --ignore-scripts --no-audit --no-fund
    verify_node="$node_bin"
fi
# Check the actual SQLite binding and application imports before replacing
# an existing installation. Importing main.js does not start a server.
"$verify_node" --input-type=module -e 'await import("./server/main.js")' ||
    fail 'Game modules could not load. Check the runtime and extract the full archive.'
cd -- "$data"

# %q produces safe Bash literals for absolute paths (including spaces).
{
    printf '#!/usr/bin/env bash\n'
    printf 'exec %q --no-fork -n %q %q %q %q %q\n' \
        "$flock_bin" "$state/session.lock" "$node_bin" "$data/app/launch.mjs" "$config" "$state"
} >"$stage/launcher"
chmod 700 "$stage/launcher"

# Desktop Entry Exec expands % field codes in addition to its own quoting.
desktop_exec() {
    local value="$1"
    value="${value//\\/\\\\\\\\}"
    value="${value//\"/\\\\\"}"
    value="${value//\$/\\\\\$}"
    value="${value//\`/\\\\\`}"
    value="${value//%/%%}"
    printf '"%s"' "$value"
}
desktop_value() {
    local value="$1"
    value="${value//\\/\\\\}"
    printf '%s' "$value"
}
cat >"$stage/entry" <<EOF
[Desktop Entry]
Type=Application
Name=EmptyEpsilon TV
Comment=Start the starship bridge and crew lobby on the TV
Exec=$(desktop_exec "$launcher")
Icon=$(desktop_value "$data/app/logo.svg")
Terminal=false
Categories=Game;Simulation;
StartupNotify=false
EOF

if [[ -d "$data/app" ]]; then
    backup="$stage/previous"
    mv -- "$data/app" "$backup"
fi
mv -- "$stage/app" "$data/app"
mv -- "$stage/launcher" "$launcher"
mv -- "$stage/entry" "$applications/$desktop_id"
chmod 700 "$data/app/uninstall.sh"

if [[ ! -f "$config/.env" ]]; then
    cp -- "$here/config.env" "$config/.env"
    chmod 600 "$config/.env"
fi
if [[ "$autostart" == yes || ( "$autostart" == keep && -f "$autostarts/$desktop_id" ) ]]; then
    mkdir -p -- "$autostarts"
    cp -- "$applications/$desktop_id" "$autostarts/$desktop_id"
elif [[ "$autostart" == no ]]; then
    rm -f -- "$autostarts/$desktop_id"
fi

printf '\nInstalled EmptyEpsilon TV. Open it from the application menu or run:\n  %s\n' "$launcher"
printf 'Configuration: %s\nLogs: %s\nUninstall: %s\n' "$config/.env" "$state/launcher.log" "$data/app/uninstall.sh"
