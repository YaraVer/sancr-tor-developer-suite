#!/bin/sh
# Linux, GTK3 display, WebKitGTK 4.1. Use a disposable profile.
set -eu
root=$(pwd)
sandbox=$(mktemp -d)
trap 'rm -rf "$sandbox"' EXIT
export HOME="$sandbox" XDG_DATA_HOME="$sandbox/data" XDG_CACHE_HOME="$sandbox/cache" XDG_CONFIG_HOME="$sandbox/config"
gcc -o "$sandbox/run" tests/webkit.c -l:libwebkit2gtk-4.1.so.0 -l:libjavascriptcoregtk-4.1.so.0 -l:libgtk-3.so.0 -l:libgobject-2.0.so.0 -l:libglib-2.0.so.0 -l:libcairo.so.2
url=$(python3 -c 'from pathlib import Path; print(Path("index.html").resolve().as_uri())')
timeout 150 "$sandbox/run" "$url" < "$root/tests/webkit.js"
python3 tests/prepare-web.py | timeout 90 "$sandbox/run" "$url"
WIDTH=1440 HEIGHT=900 timeout 90 "$sandbox/run" "$url" < "$root/tests/bed34.js"
WIDTH=1600 HEIGHT=970 timeout 90 "$sandbox/run" "$url" < "$root/tests/scenes34.js"
WIDTH=1600 HEIGHT=970 timeout 120 "$sandbox/run" "$url" < "$root/tests/linen.js"
WIDTH=1440 HEIGHT=1000 timeout 120 "$sandbox/run" "$url" < "$root/tests/fittings.js"
WIDTH=1440 HEIGHT=900 timeout 150 "$sandbox/run" "$url" < "$root/tests/visual.js"
WIDTH=1440 HEIGHT=900 timeout 90 "$sandbox/run" "$url" < "$root/tests/field-fit.js"
WIDTH=1440 HEIGHT=1080 timeout 90 "$sandbox/run" "$url" < "$root/tests/weapons.js"
WIDTH=1440 HEIGHT=1000 timeout 150 "$sandbox/run" "$url" < "$root/tests/tailoring.js"
WIDTH=1440 HEIGHT=900 timeout 90 "$sandbox/run" "$url" < "$root/tests/pack-web.js"
WIDTH=1366 HEIGHT=768 timeout 90 "$sandbox/run" "$url" < "$root/tests/academy.js"
python3 tests/campaign-web.py | WIDTH=1366 HEIGHT=768 timeout 200 "$sandbox/run" "$url"
