#!/usr/bin/env sh
# Regénère les images d'aperçu des liens (public/og/*.png) depuis scripts/og/og.html avec Chrome headless.
# Usage : sh scripts/og/render.sh (depuis la racine du dépôt, après pnpm install pour les polices)
set -eu
CHROME=${CHROME:-google-chrome}
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
mkdir -p "$ROOT/public/og"
for variant in site jeu; do
  "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1200,630 --virtual-time-budget=2000 \
    --screenshot="$ROOT/public/og/$variant.png" "file://$ROOT/scripts/og/og.html?v=$variant" 2>/dev/null
done
ls -l "$ROOT/public/og"
