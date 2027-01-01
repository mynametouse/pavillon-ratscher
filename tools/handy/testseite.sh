#!/bin/bash
# The test website on this machine, opened as Falko does before it begins, and the visitor of weg_planer.js ('tester', or TEIL=beispiel|eigen) in its pages:
#   tools/handy/testseite.sh <project of viz3/planer/erprobung/bauen.py> <port> <out>        → http://localhost:<port>/freunde
# (the services that run on Cloudflare: tools/erprobung/server.mjs, on the port above; the database of the answers is <out>/test.db)
set -u
P=$1; N=$2; OUT=$3; D=$((N + 1)); HIER=$(dirname "$0"); mkdir -p "$OUT/zugang"
ZUGANG="$OUT/zugang" KONTEN="$OUT/konten.db" SEITE=test node --no-warnings "$HIER/../erprobung/server.mjs" "$P" $D "$OUT/test.db" > "$OUT/seite.log" 2>&1 & A=$!
trap 'kill $A $B 2> /dev/null' EXIT; sleep 3
M=$(curl -s --noproxy localhost -H 'content-type: application/json' -d '{"neu":"Probe und Garten"}' "http://localhost:$D/api/passwort" | python3 -c "import json, sys; print(json.load(sys.stdin)['marke'])")
curl -s --noproxy localhost -H 'content-type: application/json' -H "authorization: Bearer $M" -d '{"impressum":"Erika Muster\nMusterweg 1\n12345 Musterstadt\ntest@example.org","frei":"ja"}' "http://localhost:$D/api/einstellung"; echo
python3 "$HIER/server.py" "$N" - "$OUT" "planer:${TEIL:-tester}" "http://localhost:$D" & B=$!
wait $B
