#!/usr/bin/env bash
# laufzeit.sh: the services of the two websites in Cloudflare's own runtime (workerd with its databases, on this machine, without an account): empty databases, the first password, imprint and
# „Test öffnen“, fifty people at once, the evaluation; accounts with their gardens, who has which function; the public site closed and open. What our stand-in (server.mjs, d1.mjs) lets pass and
# Cloudflare does not would show here
set -euo pipefail
cd "$(dirname "$0")/../.."
T=$(mktemp -d); G=''; A=${1:-8791}; B=$((A + 1))
ende() { for g in $G; do kill -- "-$g" 2>/dev/null || true; done; rm -rf "$T"; }
trap ende EXIT
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
# both sites, each with its own pages and services, the accounts in one folder of databases for both
for W in test offen; do
  mkdir -p "$T/$W/seite/planer"
  SEITE=$W python3 viz3/planer/erprobung/bauen.py "$T/$W" dienste
  cp viz3/planer/erprobung/seiten/{impressum,datenschutz,index,404,bald}.html "$T/$W/seite/"
  echo '<!doctype html><title>Planer</title>' > "$T/$W/seite/planer/index.html"
done
printf '/freunde /?von=freunde 302\n' > "$T/test/seite/_redirects"; printf '/ /planer/ 302\n' > "$T/offen/seite/_redirects"
printf '{"version":1,"include":["/api/*","/impressum","/datenschutz"],"exclude":[]}' > "$T/test/seite/_routes.json"
printf '{"version":1,"include":["/api/*","/impressum","/datenschutz","/","/planer/"],"exclude":[]}' > "$T/offen/seite/_routes.json"; rm "$T/offen/seite/index.html"
lauf() { # <site> <port> <more>
  (cd "$T/$1" && exec setsid npx --yes wrangler@4.177.0 pages dev seite --d1 KONTEN=gartenkonten "${@:3}" --binding "SEITE=$1" --binding FASSUNG=probe --persist-to "$T/daten" --compatibility-date 2026-12-01 --port "$2" --inspector-port "$(($2 + 100))" --ip 127.0.0.1 > "$T/$1.txt" 2>&1) &
  sleep 1; G="$G $(pgrep -f "wrangler.*pages dev seite .*--port $2 " | head -1 | xargs -r ps -o pgid= -p | tr -d ' ')"
}
# one after the other, and once more if need be: both open the same databases, and two that begin at the same moment stand in each other's way (SQLITE_BUSY, then one of them is gone)
da() { for _ in $(seq 1 "$2"); do curl -s -o /dev/null --noproxy 127.0.0.1 "http://127.0.0.1:$1/impressum" && return 0; sleep 1; done; return 1; }
lauf test "$A" --d1 DB=gartenprobe --d1 DINGE=gartendinge; da "$A" 60 || { echo "note the first runtime is started again"; lauf test "$A" --d1 DB=gartenprobe --d1 DINGE=gartendinge; da "$A" 60 || true; }
lauf offen "$B"; da "$B" 60 || { echo "note the second runtime is started again"; lauf offen "$B"; da "$B" 60 || true; }
node --no-warnings tools/erprobung/laufzeit.mjs "http://127.0.0.1:$A" "http://127.0.0.1:$B" || { for w in test offen; do tail -n 30 "$T/$w.txt" | cut -c1-300; done; exit 1; }
