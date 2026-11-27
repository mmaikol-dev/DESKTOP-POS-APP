#!/usr/bin/env bash
# Install Meridian POS desktop entries and branded icons into the current user's
# XDG data home, so GNOME can show the app in Activities, the dock and search.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA_HOME="${XDG_DATA_HOME:-$HOME/.local/share}"
APP_DIR="$DATA_HOME/applications"
ICON_DIR="$DATA_HOME/icons/hicolor"

mkdir -p "$APP_DIR"

for template in "$PROJECT_DIR"/assets/*.desktop; do
  sed "s|@PROJECT_DIR@|$PROJECT_DIR|g" "$template" > "$APP_DIR/$(basename "$template")"
done

for size in 32 64 128 256; do
  target="$ICON_DIR/${size}x${size}/apps"
  mkdir -p "$target"
  python3 - "$PROJECT_DIR/src-tauri/icons/source.png" "$target/com.meridian.pos.png" "$size" <<'PY'
import sys
from PIL import Image

source, target, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
image = Image.open(source).convert("RGBA")
image.resize((size, size), Image.Resampling.LANCZOS).save(target)
PY
done

mkdir -p "$ICON_DIR/scalable/apps"
cp "$PROJECT_DIR/src-tauri/icons/meridian-pos.svg" "$ICON_DIR/scalable/apps/com.meridian.pos.svg"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APP_DIR" >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -q -t "$ICON_DIR" >/dev/null 2>&1 || true
fi

echo "Desktop entries installed in $APP_DIR"
echo "Icons installed in $ICON_DIR"
