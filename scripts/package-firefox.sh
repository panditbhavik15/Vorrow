#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
VERSION="$(node -p "require('./pause-ext/manifest.firefox.json').version")"
OUT="vorrow-pause-firefox-${VERSION}.zip"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cp -r pause-ext/* "$TMP/"
cp pause-ext/manifest.firefox.json "$TMP/manifest.json"
rm -f "$TMP/manifest.firefox.json" "$TMP/package.json"

(cd "$TMP" && zip -r "$OLDPWD/$OUT" . -x '*.DS_Store')
echo "Built $OUT"
