#!/usr/bin/env bash
set -euo pipefail

purge=false
case "${1:-}" in
    '') ;;
    --purge) purge=true ;;
    *) printf 'Usage: ./uninstall.sh [--purge]\n' >&2; exit 1 ;;
esac
[[ $# -le 1 ]] || exit 1
[[ "$(id -u)" != 0 ]] || { printf 'Run as the desktop user.\n' >&2; exit 1; }

data="${XDG_DATA_HOME:-$HOME/.local/share}/emptyepsilon-tv"
config="${XDG_CONFIG_HOME:-$HOME/.config}/emptyepsilon-tv"
state="${XDG_STATE_HOME:-$HOME/.local/state}/emptyepsilon-tv"
desktop_id="io.github.tmansmann0.EmptyEpsilonTV.desktop"
mkdir -p -- "$state"
exec 9>"$state/session.lock"
flock -n 9 || { printf 'Close EmptyEpsilon TV before uninstalling.\n' >&2; exit 1; }

rm -f -- "$HOME/.local/bin/emptyepsilon-tv" \
    "${XDG_DATA_HOME:-$HOME/.local/share}/applications/$desktop_id" \
    "${XDG_CONFIG_HOME:-$HOME/.config}/autostart/$desktop_id"
rm -rf -- "$data/app"
rmdir -- "$data" 2>/dev/null || true
if [[ "$purge" == true ]]; then
    rm -rf -- "$config" "$state" "$HOME/snap/chromium/common/emptyepsilon-tv"
else
    printf 'Kept configuration and logs in %s and %s.\n' "$config" "$state"
fi
printf 'Removed EmptyEpsilon TV.\n'
