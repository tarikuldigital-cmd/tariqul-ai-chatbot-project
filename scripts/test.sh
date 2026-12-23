#!/usr/bin/env bash
# One command that checks everything: PHP syntax, build contents and the running site.
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "FAIL: $1"; exit 1; }

while IFS= read -r f; do php -l "$f" >/dev/null || fail "syntax: $f"; done < <(find api -name '*.php' -not -path '*/vendor/*')
./scripts/build-live.sh
leaked=$(find build/live \( -name '*.md' -o -name '*.sql' -o -name '.env*' -o -name 'llms*' -o -name tests \) | head -1)
[ -z "$leaked" ] || fail "private file in the public build: $leaked"
[ -f build/live/api/src/.htaccess ] || fail "api/src is not protected"

port=${PORT:-8099}
php -S "127.0.0.1:$port" -t build/live api/tests/router.php >/dev/null 2>&1 &
pid=$!; trap 'kill $pid 2>/dev/null' EXIT
for _ in $(seq 20); do curl -sf "127.0.0.1:$port/api/health" >/dev/null && break; sleep 0.2; done
base="127.0.0.1:$port"
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }

curl -s "$base/" | grep -q '<title>Tariq AI' || fail "home page"
curl -s "$base/api/health" | grep -q '"status":"ok"' || fail "health"
curl -s "$base/api/health" | grep -q "\"version\":\"$(git rev-parse --short HEAD)\"" || fail "version"
[ "$(code "$base/api/nope")" = 404 ] || fail "unknown path must be 404"
[ "$(code -X POST "$base/api/health")" = 405 ] || fail "POST must be 405"
first=$(curl -sN -o /dev/null -w '%{time_starttransfer} %{time_total}' "$base/api/stream-test")
awk -v t="$first" 'BEGIN{split(t,a," "); exit !(a[2]-a[1] > 1)}' || fail "stream arrived all at once ($first)"
echo "All checks passed"
