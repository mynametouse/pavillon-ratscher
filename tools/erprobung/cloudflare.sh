#!/usr/bin/env bash
# cloudflare.sh <folder>: builds the website of the product test into <folder> and puts it online at Cloudflare (docs/planer/erprobung.md). On the first time it makes the project and the
# database (kept inside the EU); the tables are made by the service itself. Needs in the environment: CLOUDFLARE_API_TOKEN (Pages and D1, both „Edit“) and CLOUDFLARE_ACCOUNT_ID
set -euo pipefail
cd "$(dirname "$0")/../.."
P="${1:?folder}" N=gartenprobe
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
W="npx --yes wrangler@4.177.0"
# whose account: the key knows it, as a rule
if [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  CLOUDFLARE_ACCOUNT_ID=$(curl -s --max-time 30 -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" https://api.cloudflare.com/client/v4/accounts | python3 -c "import json, sys; L = json.load(sys.stdin).get('result') or []; print(L[0]['id'] if len(L) == 1 else '')" || true)
  [ -n "$CLOUDFLARE_ACCOUNT_ID" ] || { echo "::error title=Cloudflare::Der Schlüssel gilt nicht, oder er sagt nicht, zu welchem Konto er gehört (Secret CLOUDFLARE_ACCOUNT_ID anlegen)"; exit 1; }
  export CLOUDFLARE_ACCOUNT_ID
fi
# (what wrangler lists, whatever the columns are called: the row that has our name in it)
zeile() { python3 -c "import json, sys; L = json.load(sys.stdin); print(json.dumps(next((d for d in L if '$N' in map(str, d.values())), {})))"; }
datenbank() { $W d1 list --json | zeile | python3 -c "import json, sys; print(json.load(sys.stdin).get('uuid', ''))"; }
adresse() { $W pages project list --json | zeile | grep -oE '[a-z0-9-]+\.pages\.dev' | head -1 || true; }
DB=$(datenbank)
if [ -z "$DB" ]; then $W d1 create "$N" --jurisdiction eu > /dev/null; DB=$(datenbank); fi
[ -n "$DB" ] || { echo "::error title=Cloudflare::Die Datenbank lässt sich nicht anlegen"; exit 1; }
# where does it lie? (the privacy page promises the EU)
WO=$( ($W d1 list --json | zeile; $W d1 info "$N" --json 2>/dev/null || true) | python3 -c "
import json, re, sys
t = sys.stdin.read(); print(' '.join(sorted(set(k + '=' + str(v) for k, v in re.findall(r'\"(jurisdiction|running_in_region|region|num_tables|file_size|database_size)\"\s*:\s*\"?([^\",}]+)', t)))))")
echo "::notice title=Datenbank::$WO"
A=$(adresse)
if [ -z "$A" ]; then $W pages project create "$N" --production-branch main --compatibility-date 2026-12-01 > /dev/null; A=$(adresse); fi
[ -n "$A" ] || { echo "::error title=Cloudflare::Das Projekt lässt sich nicht anlegen"; exit 1; }
ADRESSE="https://$A" DB_ID="$DB" python3 viz3/planer/erprobung/bauen.py "$P"
(cd "$P" && $W pages deploy --project-name "$N" --branch main --commit-dirty=true | tail -3)
# does it answer, with its database?
for i in $(seq 1 24); do
  S=$(curl -s --max-time 20 "https://$A/api/stand" || true)
  if echo "$S" | grep -q '"eingerichtet"'; then echo "::notice title=Testseite::https://$A $S"; exit 0; fi
  sleep 5
done
echo "::error title=Cloudflare::https://$A antwortet nicht: $(echo "$S" | cut -c1-200)"
exit 1
