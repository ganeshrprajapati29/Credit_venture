#!/usr/bin/env bash
# Build one upload-ready ZIP for Hostinger (Node.js app):
#   /            landing page (backend/public/site/index.html)
#   /download    Android APK  (latest GitHub release)
#   /admin       admin panel  (React build, same-origin API)
#   /api/v1      API
# Usage: bash deploy/build-hostinger.sh  → credit-ventures-hostinger.zip in the repo root
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/credit-ventures-hostinger.zip"

echo "==> Admin panel (/admin)"
(cd "$ROOT/admin" && npm ci --silent && VITE_BASE=/admin/ VITE_API_URL=/api/v1 npm run build >/dev/null)
rm -rf "$ROOT/backend/public/admin" && cp -r "$ROOT/admin/dist" "$ROOT/backend/public/admin" && rm -f "$ROOT/backend/public/admin/.htaccess"

echo "==> Latest APK"
mkdir -p "$ROOT/backend/public/downloads"
URL="${APK_DOWNLOAD_URL:-$(curl -fsSL https://api.github.com/repos/ganeshrprajapati29/Credit_venture/releases/latest | grep -o 'https://[^"]*\.apk' | head -1)}"
curl -fL -o "$ROOT/backend/public/downloads/CreditVentures.apk" "$URL"

echo "==> ZIP"
STAGE="$(mktemp -d)"
tar -C "$ROOT" --exclude=backend/node_modules --exclude=backend/.env --exclude=backend/.env.production \
  --exclude='backend/uploads/private/*' --exclude='backend/uploads/public/*' --exclude='backend/logs' -cf - backend | tar -C "$STAGE" -xf -
rm -f "$OUT" && (cd "$STAGE/backend" && zip -qr "$OUT" .)
rm -rf "$STAGE"
ls -lh "$OUT"
