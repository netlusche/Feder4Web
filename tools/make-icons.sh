#!/bin/sh
# Renders the PNG icons from design/*.svg with headless Chrome (no extra dependencies).
# Usage: npm run icons
set -e
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
[ -x "$CHROME" ] || CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser)"
TMP="$(mktemp -d)"
render() { # svg size out
  printf '<html><body style="margin:0;background:transparent"><img src="%s" width="%s" height="%s"></body></html>' \
    "file://$PWD/$1" "$2" "$2" > "$TMP/page.html"
  "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --default-background-color=00000000 --window-size="$2,$2" \
    --screenshot="$PWD/$3" "file://$TMP/page.html" >/dev/null 2>&1
  echo "  $3"
}
render design/icon.svg 192 public/icons/icon-192.png
render design/icon.svg 512 public/icons/icon-512.png
render design/icon-maskable.svg 512 public/icons/icon-maskable-512.png
render design/icon-maskable.svg 180 public/icons/apple-touch-icon.png
cp design/icon.svg public/favicon.svg
rm -rf "$TMP"
