#!/bin/sh
# Retake the four screenshots in screenshots/ from the game's own ?shot= scenes.
# Needs the game served locally (node serve.ts) and Google Chrome; macOS's sips re-encodes the
# PNG that headless Chrome writes as a JPEG small enough for the bounty's 256 KiB cap.
#   sh tools/take-screenshots.sh [http://localhost:8080]
set -eu
base="${1:-http://localhost:8080}"
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
here="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
for pair in 1-kitchen-chase:kitchen 2-title:title 3-farmyard-sneak:farmyard 4-escaped:escaped; do
  name="${pair%%:*}"
  scene="${pair##*:}"
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1280,720 --virtual-time-budget=3000 \
    --screenshot="$work/$name.png" "$base/?shot=$scene" >/dev/null 2>&1
  sips -s format jpeg -s formatOptions 85 "$work/$name.png" --out "$here/screenshots/$name.jpg" >/dev/null
done
ls -l "$here/screenshots"
