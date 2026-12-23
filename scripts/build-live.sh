#!/usr/bin/env bash
# Collects only the public files into build/live. That folder becomes the `live` branch, which Hostinger publishes.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf build/live && mkdir -p build/live/api

if [ -f web/package.json ]; then
  (cd web && npm ci && npm run build)
  cp -R web/dist/. build/live/
else
  cp -R web/public/. build/live/
fi
cp -R api/index.php api/.htaccess api/src build/live/api/
git rev-parse --short HEAD > build/live/api/src/version.txt
[ -d api/vendor ] && cp -R api/vendor build/live/api/ && echo 'Require all denied' > build/live/api/vendor/.htaccess
cat > build/live/.htaccess <<'H'
Options -Indexes
RewriteEngine On
RewriteRule (^|/)\.(?!well-known) - [F]
H
echo "Built: $(find build/live -type f | wc -l) files"
