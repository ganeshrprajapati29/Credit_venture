#!/usr/bin/env bash
# Builds credit-ventures-website.zip for Hostinger public_html:
#   /            customer website (web/)  – login, apply, track, pay
#   /admin       admin panel (admin/)
#   /CreditVentures.apk  Android app  (/download redirects here)
# Usage: deploy/build-website.sh [path/to/app.apk]
#   API_URL=https://your-backend/api/v1 deploy/build-website.sh app.apk
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)
API_URL=${API_URL:-https://jazzy-darkviolet-salmon-48.hostingersite.com/api/v1}
APK=${1:-}
OUT=$ROOT/build/website
rm -rf "$OUT" && mkdir -p "$OUT"

echo "▶ website (API: $API_URL)"
(cd web && npm ci --no-audit --no-fund >/dev/null && VITE_API_URL="$API_URL" npx vite build --outDir "$OUT" --emptyOutDir)

echo "▶ admin panel"
(cd admin && npm ci --no-audit --no-fund >/dev/null && VITE_BASE=/admin/ VITE_API_URL="$API_URL" npx vite build --outDir "$OUT/admin" --emptyOutDir)
rm -f "$OUT/admin/.htaccess"   # root .htaccess handles /admin routes

if [ -n "$APK" ]; then
  cp "$APK" "$OUT/CreditVentures.apk"
elif [ -f backend/public/downloads/CreditVentures.apk ]; then
  cp backend/public/downloads/CreditVentures.apk "$OUT/CreditVentures.apk"
else
  echo "⚠ no APK given – /download will 404 until CreditVentures.apk is uploaded"
fi

cat > "$OUT/.htaccess" <<'HT'
# Credit Ventures website (Hostinger: upload into public_html)
DirectoryIndex index.html
Options -Indexes

AddType application/vnd.android.package-archive .apk
<FilesMatch "\.apk$">
  Header set Content-Disposition "attachment; filename=CreditVentures.apk"
</FilesMatch>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # Force HTTPS
  RewriteCond %{HTTPS} off
  RewriteCond %{HTTP:X-Forwarded-Proto} !https
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]

  # App download links
  RewriteRule ^(download|download/app|app\.apk)/?$ /CreditVentures.apk [R=302,L]

  # Old .php links → clean routes
  RewriteRule ^index\.php$ / [R=301,L]
  RewriteRule ^(privacy-policy|terms|loan-policy|grievance)\.(php|html)$ /$1 [R=301,L]

  # Admin panel: /admin → /admin/, unknown /admin/* → admin/index.html
  RewriteRule ^admin$ /admin/ [R=301,L]
  RewriteCond %{REQUEST_URI} ^/admin/
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule ^ /admin/index.html [L]

  # Website: every other non-file route → index.html (React router)
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_URI} !^/assets/
  RewriteRule ^ /index.html [L]
</IfModule>

<IfModule mod_headers.c>
  <FilesMatch "index\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <FilesMatch "\.(js|css|woff2?)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set X-Frame-Options "SAMEORIGIN"
</IfModule>
HT

rm -f "$ROOT/credit-ventures-website.zip"
(cd "$OUT" && zip -qr9 "$ROOT/credit-ventures-website.zip" . -x '*.map')
echo "✔ $ROOT/credit-ventures-website.zip"
unzip -l "$ROOT/credit-ventures-website.zip" | tail -1
