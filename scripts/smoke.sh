#!/usr/bin/env bash
# Checks a running server without signing in or spending AI credit.
# Usage: ./scripts/smoke.sh https://ai.tariqul.digital
set -uo pipefail
base=${1:?Usage: smoke.sh <address>}
bad=0
check() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1: expected $3, got $2"; bad=1; fi; }
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
has() { case "$(curl -s "$base$1")" in *"$2"*) echo yes ;; *) echo no ;; esac; }

check "health answers"                "$(code "$base/api/health")" 200
check "database is connected"         "$(has /api/health '"database":"ok"')" yes
check "home page"                     "$(has / '<title>Tariq AI')" yes
manifest=$(curl -s "$base/manifest.webmanifest" | node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).short_name' 2>/dev/null)
check "app manifest is valid JSON"    "$manifest" "Tariq AI"
check "service worker"                "$(code "$base/sw.js")" 200
for p in overview settings users skills; do
  check "admin $p needs login"        "$(code "$base/api/admin/$p")" 401
done
check "admin rejects a made-up token" "$(code -H "Authorization: Bearer $(printf 'x%.0s' $(seq 60))" "$base/api/admin/overview")" 401
check "chats need login"              "$(code "$base/api/chats")" 401
check "chat export needs login"       "$(code "$base/api/chats/export/all")" 401
check "bad JSON is refused"           "$(code -X POST -H 'content-type: application/json' -d 'oops' "$base/api/chat")" 400
check "unknown API path"              "$(code "$base/api/nope")" 404
check "missing asset is not the page" "$(code "$base/assets/nope.js")" 404
leak=$(curl -s "$base/api/bootstrap" | grep -qiE 'apikey|encrypted|baseurl|systemprompt' && echo leak || echo clean)
check "public config holds no key"    "$leak" clean
exit $bad
