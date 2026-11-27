#!/usr/bin/env bash
# Launch the development desktop window without racing the Vite dev server.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEV_URL="http://localhost:1431"
VITE_PID=""

cd "$PROJECT_DIR"

if ! curl -fsS "$DEV_URL" >/dev/null 2>&1; then
  nohup npm run dev > /tmp/opencode/meridian-vite.log 2>&1 &
  VITE_PID=$!
fi

cleanup() {
  if [ -n "$VITE_PID" ]; then
    kill "$VITE_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

for _ in $(seq 1 60); do
  if curl -fsS "$DEV_URL" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! curl -fsS "$DEV_URL" >/dev/null 2>&1; then
  echo "Meridian POS dev server did not start at $DEV_URL" >&2
  exit 1
fi

if [ ! -x src-tauri/target/debug/meridian-pos ]; then
  cargo build --manifest-path src-tauri/Cargo.toml
fi

src-tauri/target/debug/meridian-pos
