#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"
mkdir -p tmp

exec 9>"$DIR/tmp/deploy.lock"
flock -n 9 || exit 0

export PATH="/home/escaleira/.local/node/bin:/home/escaleirex/.local/node/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

git fetch -q origin main
OLD="$(git rev-parse HEAD)"
NEW="$(git rev-parse origin/main)"

if [ "$OLD" = "$NEW" ]; then
  exit 0
fi

CHANGED="$(git diff --name-only "$OLD" "$NEW")"
git pull -q --ff-only origin main

if echo "$CHANGED" | grep -qE '^package(-lock)?\.json$'; then
  npm ci --omit=dev --no-audit --no-fund
fi

RESTARTED="no"
if echo "$CHANGED" | grep -qE '(^server\.js$|\.cjs$|^package(-lock)?\.json$|^feeds\.json$|^nb$)'; then
  systemctl --user restart radarportatil.service
  RESTARTED="yes"
fi

echo "$(date -Iseconds) deployed ${OLD:0:7}..${NEW:0:7} restart=${RESTARTED} files=$(echo "$CHANGED" | tr '\n' ',')" >> "$DIR/tmp/deploy.log"
