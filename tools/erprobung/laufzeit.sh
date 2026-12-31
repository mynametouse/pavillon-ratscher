#!/usr/bin/env bash
# laufzeit.sh: the service of the product test in Cloudflare's own runtime (workerd with its database, on this machine, without an account): an empty database, the first password, imprint and
# „Test öffnen“, fifty people at once, the evaluation. What our stand-in (server.mjs, d1.mjs) lets pass and Cloudflare does not would show here
set -euo pipefail
cd "$(dirname "$0")/../.."
T=$(mktemp -d); S=''
ende() { [ -z "$S" ] || kill -- "-$S" 2>/dev/null || true; rm -rf "$T"; }
trap ende EXIT
mkdir -p "$T/seite"
cp -r viz3/planer/erprobung/functions viz3/planer/erprobung/dienst "$T/"
cp viz3/planer/erprobung/seiten/{impressum,datenschutz,index,404}.html "$T/seite/"
printf '/freunde /?von=freunde 302\n' > "$T/seite/_redirects"
printf '{"version":1,"include":["/api/*","/impressum","/datenschutz"],"exclude":[]}' > "$T/seite/_routes.json"
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
(cd "$T" && exec setsid npx --yes wrangler@4.177.0 pages dev seite --d1 DB=gartenprobe --compatibility-date 2026-12-01 --port "${1:-8791}" --ip 127.0.0.1 > "$T/lauf.txt" 2>&1) &
S=$!
sleep 1; S=$(pgrep -f "wrangler.*pages dev seite .*--port ${1:-8791}" | head -1 | xargs -r ps -o pgid= -p | tr -d ' ')
node tools/erprobung/laufzeit.mjs "http://127.0.0.1:${1:-8791}" || { tail -40 "$T/lauf.txt" | cut -c1-300; exit 1; }
